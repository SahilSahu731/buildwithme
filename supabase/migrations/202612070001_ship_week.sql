-- Ship week and trial sprints: weekly commitments with proof, cheers, and
-- two-week sprints between two builders. All writes go through RPCs so the
-- weekly cap, sprint membership and block rules live in one place.
begin;

create table public.sprints (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  partner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 80),
  pitch text not null check (char_length(btrim(pitch)) between 10 and 600),
  status text not null default 'invited' check (status in ('invited','active','declined','completed')),
  starts_on date,
  ends_on date,
  conversation_id uuid references public.conversations(id) on delete set null,
  created_at timestamptz not null default now(),
  check (owner_id <> partner_id),
  check ((status in ('active','completed')) = (starts_on is not null and ends_on is not null))
);
create table public.ship_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  sprint_id uuid references public.sprints(id) on delete set null,
  week date not null check (extract(isodow from week) = 1),
  text text not null check (char_length(btrim(text)) between 3 and 140),
  status text not null default 'planned' check (status in ('planned','shipped','missed')),
  proof_url text check (proof_url is null or (char_length(proof_url) <= 2048 and proof_url ~* '^https?://[^[:space:]]+$')),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create table public.ship_cheers (
  goal_id uuid not null references public.ship_goals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (goal_id, user_id)
);
create index ship_goals_user_week_idx on public.ship_goals(user_id, week);
create index ship_goals_week_idx on public.ship_goals(week, status);
create index ship_goals_sprint_idx on public.ship_goals(sprint_id);
create index ship_cheers_user_idx on public.ship_cheers(user_id);
create index sprints_owner_idx on public.sprints(owner_id, status);
create index sprints_partner_idx on public.sprints(partner_id, status);

alter table public.sprints enable row level security;
alter table public.ship_goals enable row level security;
alter table public.ship_cheers enable row level security;
revoke all on public.sprints, public.ship_goals, public.ship_cheers from public, anon, authenticated;
grant select on public.ship_goals, public.ship_cheers, public.sprints to authenticated;

-- Shipping is public proof of work, minus anyone on either side of a block.
create policy ship_goals_read on public.ship_goals for select to authenticated using
  (user_id = auth.uid() or private.recruiting_can_interact(user_id));
create policy ship_cheers_read on public.ship_cheers for select to authenticated using
  (private.recruiting_can_interact(user_id)
   and exists (select from public.ship_goals g where g.id = goal_id));
-- Invitations stay between the pair; running and finished sprints are public.
create policy sprints_read on public.sprints for select to authenticated using (
  owner_id = auth.uid() or partner_id = auth.uid()
  or (status in ('active','completed')
      and private.recruiting_can_interact(owner_id)
      and private.recruiting_can_interact(partner_id))
);

create trigger ship_goals_rate_limit before insert on public.ship_goals for each row execute function private.limit_content_writes();
create trigger ship_cheers_rate_limit before insert on public.ship_cheers for each row execute function private.limit_content_writes();
create trigger sprints_rate_limit before insert on public.sprints for each row execute function private.limit_content_writes();

create function private.current_week() returns date
language sql stable set search_path='' as $$
  select date_trunc('week', now() at time zone 'utc')::date
$$;
revoke all on function private.current_week() from public;

create function public.add_ship_goal(goal_text text, project uuid default null, sprint uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); this_week date := private.current_week(); created uuid;
begin
  if actor is null then raise exception 'Sign in to commit to a goal.' using errcode='42501'; end if;
  perform 1 from public.profiles where id = actor for update;
  if (select count(*) from public.ship_goals where user_id = actor and ship_goals.week = this_week) >= 5 then
    raise exception 'You can commit to 5 goals a week.' using errcode='22023';
  end if;
  if project is not null and not exists (
    select from public.projects p where p.id = project and (p.owner_id = actor
      or exists (select from public.project_members m where m.project_id = p.id and m.user_id = actor))
  ) then
    raise exception 'Pick one of your own projects.' using errcode='42501';
  end if;
  if sprint is not null and not exists (
    select from public.sprints s where s.id = sprint and s.status = 'active' and actor in (s.owner_id, s.partner_id)
  ) then
    raise exception 'That sprint is not active.' using errcode='42501';
  end if;
  insert into public.ship_goals(user_id, project_id, sprint_id, week, text)
    values (actor, project, sprint, this_week, btrim(goal_text)) returning id into created;
  return created;
end;$$;

create function public.set_ship_goal(target uuid, new_status text, proof text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
  if new_status is null or new_status not in ('planned','shipped','missed') then
    raise exception 'Invalid goal status.' using errcode='22023';
  end if;
  update public.ship_goals set
    status = new_status,
    proof_url = case when new_status = 'shipped' then coalesce(nullif(btrim(proof), ''), proof_url) else null end,
    done_at = case when new_status = 'planned' then null else now() end
  where id = target and user_id = auth.uid();
  if not found then raise exception 'Goal unavailable.' using errcode='42501'; end if;
  if new_status <> 'shipped' then delete from public.ship_cheers where goal_id = target; end if;
end;$$;

create function public.delete_ship_goal(target uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  delete from public.ship_goals where id = target and user_id = auth.uid();
  if not found then raise exception 'Goal unavailable.' using errcode='42501'; end if;
end;$$;

create function public.toggle_ship_cheer(target uuid)
returns void language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); author uuid;
begin
  select user_id into author from public.ship_goals where id = target and status = 'shipped';
  if actor is null or author is null or author = actor or not private.recruiting_can_interact(author) then
    raise exception 'You can cheer other builders'' shipped goals.' using errcode='42501';
  end if;
  delete from public.ship_cheers where goal_id = target and user_id = actor;
  if not found then insert into public.ship_cheers(goal_id, user_id) values (target, actor); end if;
end;$$;

create function public.invite_sprint(partner uuid, sprint_title text, sprint_pitch text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); created uuid;
begin
  if actor is null or partner is null or partner = actor
    or not exists (select from public.profiles where id = partner)
    or not private.recruiting_can_interact(partner) then
    raise exception 'That builder is not available.' using errcode='42501';
  end if;
  perform 1 from public.profiles where id = actor for update;
  if exists (select from public.sprints where status in ('invited','active')
      and least(owner_id, partner_id) = least(actor, partner) and greatest(owner_id, partner_id) = greatest(actor, partner)) then
    raise exception 'You already have a sprint going with this builder.' using errcode='22023';
  end if;
  if (select count(*) from public.sprints where status in ('invited','active') and actor in (owner_id, partner_id)) >= 3 then
    raise exception 'You can run 3 sprints at once.' using errcode='22023';
  end if;
  insert into public.sprints(owner_id, partner_id, title, pitch)
    values (actor, partner, btrim(sprint_title), btrim(sprint_pitch)) returning id into created;
  return created;
end;$$;

create function public.answer_sprint(target uuid, accept boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); sprint public.sprints; thread uuid;
begin
  select * into sprint from public.sprints where id = target for update;
  if sprint.id is null or sprint.partner_id <> actor or sprint.status <> 'invited'
    or not private.recruiting_can_interact(sprint.owner_id) then
    raise exception 'This invitation is no longer open.' using errcode='42501';
  end if;
  if not accept then
    update public.sprints set status = 'declined' where id = target;
    return null;
  end if;
  insert into public.conversations(participant_low, participant_high)
    values (least(sprint.owner_id, actor), greatest(sprint.owner_id, actor))
    on conflict (participant_low, participant_high) do update set participant_low = excluded.participant_low
    returning id into thread;
  insert into public.conversation_members(conversation_id, user_id)
    values (thread, sprint.owner_id), (thread, actor) on conflict do nothing;
  update public.sprints set status = 'active', starts_on = (now() at time zone 'utc')::date,
    ends_on = (now() at time zone 'utc')::date + 13, conversation_id = thread
    where id = target;
  return thread;
end;$$;

create function public.complete_sprint(target uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.sprints set status = 'completed', ends_on = (now() at time zone 'utc')::date
    where id = target and status = 'active' and auth.uid() in (owner_id, partner_id);
  if not found then raise exception 'This sprint is not running.' using errcode='42501'; end if;
end;$$;

revoke all on function public.add_ship_goal(text,uuid,uuid), public.set_ship_goal(uuid,text,text),
  public.delete_ship_goal(uuid), public.toggle_ship_cheer(uuid), public.invite_sprint(uuid,text,text),
  public.answer_sprint(uuid,boolean), public.complete_sprint(uuid) from public, anon;
grant execute on function public.add_ship_goal(text,uuid,uuid), public.set_ship_goal(uuid,text,text),
  public.delete_ship_goal(uuid), public.toggle_ship_cheer(uuid), public.invite_sprint(uuid,text,text),
  public.answer_sprint(uuid,boolean), public.complete_sprint(uuid) to authenticated;
commit;
