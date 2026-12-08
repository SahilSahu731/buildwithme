begin;

create table public.project_roles (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  skills text[] not null default '{}' check (private.valid_labels(skills, 10)),
  commitment text not null check (char_length(btrim(commitment)) between 1 and 120),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.project_applications (
  id uuid primary key default gen_random_uuid(),
  role_id uuid not null references public.project_roles(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  introduction text not null check (char_length(btrim(introduction)) between 10 and 1200),
  work_sample text check (work_sample is null or (char_length(work_sample)<=2048 and work_sample ~* '^https?://[^[:space:]]+$')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  conversation_id uuid references public.conversations(id) on delete set null,
  conversation_started_at timestamptz,
  created_at timestamptz not null default now(),
  unique(role_id, applicant_id)
);
create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null,
  primary key(project_id,user_id)
);
create index project_roles_project_idx on public.project_roles(project_id,created_at);
create index project_applications_applicant_idx on public.project_applications(applicant_id);
create index project_members_user_idx on public.project_members(user_id);
alter table public.project_roles enable row level security;
alter table public.project_applications enable row level security;
alter table public.project_members enable row level security;
revoke all on public.project_roles, public.project_applications, public.project_members from public, anon, authenticated;
grant select on public.project_roles, public.project_members to anon, authenticated;
grant select on public.project_applications to authenticated;

-- Later community moderation migrations can narrow contact permissions without replacing these RPCs.
create function private.recruiting_can_interact(other uuid) returns boolean
language sql stable set search_path='' as $$ select true $$;
revoke all on function private.recruiting_can_interact(uuid) from public;
grant execute on function private.recruiting_can_interact(uuid) to authenticated, anon;

create policy roles_read on public.project_roles for select using
  (exists(select from public.projects p where p.id=project_id));
create policy project_members_read on public.project_members for select using
  (exists(select from public.projects p where p.id=project_id));
create policy applications_read on public.project_applications for select to authenticated using (
  exists(select from public.project_roles r join public.projects p on p.id=r.project_id
    where r.id=role_id and (applicant_id=auth.uid() or p.owner_id=auth.uid())
    and private.recruiting_can_interact(case when applicant_id=auth.uid() then p.owner_id else applicant_id end))
);
drop policy posts_insert on public.posts;
drop policy posts_update on public.posts;
create function private.can_post_to_project(project uuid) returns boolean
language sql stable set search_path='' as $$
  select exists(select from public.projects p where p.id=project
    and (p.owner_id=auth.uid() or (private.recruiting_can_interact(p.owner_id) and exists(
      select from public.project_members m where m.project_id=p.id and m.user_id=auth.uid()))))
$$;
revoke all on function private.can_post_to_project(uuid) from public;
grant execute on function private.can_post_to_project(uuid) to authenticated;
create policy posts_insert on public.posts for insert to authenticated with check
  (author_id=auth.uid() and (project_id is null or private.can_post_to_project(project_id)));
create policy posts_update on public.posts for update to authenticated using(author_id=auth.uid()) with check
  (author_id=auth.uid() and (project_id is null or private.can_post_to_project(project_id)));

create trigger project_roles_rate_limit before insert on public.project_roles for each row execute function private.limit_content_writes();
create trigger project_applications_rate_limit before insert on public.project_applications for each row execute function private.limit_content_writes();

create function public.add_project_role(project uuid, role_title text, required_skills text[], time_commitment text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from public.projects p where p.id=project and p.owner_id=auth.uid()) then
    raise exception 'Only the project owner can add a role.' using errcode='42501';
  end if;
  insert into public.project_roles(project_id,title,skills,commitment)
    values(project,btrim(role_title),required_skills,btrim(time_commitment));
end;$$;

create function public.close_project_role(target uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  update public.project_roles r set is_open=false from public.projects p
    where r.id=target and r.project_id=p.id and p.owner_id=auth.uid();
  if not found then raise exception 'Role unavailable.' using errcode='42501'; end if;
end;$$;

create function public.apply_to_project_role(target uuid, intro text, sample_url text default null) returns void
language plpgsql security definer set search_path='' as $$
declare role_row public.project_roles; owner uuid; actor uuid:=auth.uid();
begin
  select * into role_row from public.project_roles where id=target for update;
  select owner_id into owner from public.projects where id=role_row.project_id;
  if actor is null or owner is null or actor=owner or not private.recruiting_can_interact(owner) then
    raise exception 'This role is unavailable.' using errcode='42501';
  end if;
  if exists(select from public.project_applications where role_id=target and applicant_id=actor) then return; end if;
  if not role_row.is_open then raise exception 'This role is closed.' using errcode='22023'; end if;
  if exists(select from public.project_members where project_id=role_row.project_id and user_id=actor) then
    raise exception 'You are already on this team.' using errcode='22023';
  end if;
  insert into public.project_applications(role_id,applicant_id,introduction,work_sample) values(target,actor,btrim(intro),nullif(btrim(sample_url),''));
end;$$;

create function public.review_project_application(target uuid, decision text) returns uuid
language plpgsql security definer set search_path='' as $$
declare application public.project_applications; role_row public.project_roles; actor uuid:=auth.uid(); thread uuid;
begin
  select * into application from public.project_applications where id=target for update;
  select * into role_row from public.project_roles where id=application.role_id;
  if not exists(select from public.projects where id=role_row.project_id and owner_id=actor)
    or not private.recruiting_can_interact(application.applicant_id) then
    raise exception 'Application unavailable.' using errcode='42501';
  end if;
  if decision='reply' and application.status<>'declined' then
    insert into public.conversations(participant_low,participant_high)
      values(least(actor,application.applicant_id),greatest(actor,application.applicant_id))
      on conflict(participant_low,participant_high) do update set participant_low=excluded.participant_low returning id into thread;
    insert into public.conversation_members(conversation_id,user_id) values(thread,actor),(thread,application.applicant_id)
      on conflict do nothing;
    update public.project_applications set conversation_id=thread,
      conversation_started_at=coalesce(conversation_started_at,now()) where id=target;
    return thread;
  end if;
  if decision is null or decision not in ('accepted','declined') then raise exception 'Invalid application decision.' using errcode='22023'; end if;
  if application.status=decision then return application.conversation_id; end if;
  if application.status<>'pending' then raise exception 'This application has already been reviewed.' using errcode='22023'; end if;
  update public.project_applications set status=decision where id=target;
  if decision='accepted' then
    insert into public.project_members(project_id,user_id,role_title)
      values(role_row.project_id,application.applicant_id,role_row.title) on conflict do nothing;
  end if;
  return application.conversation_id;
end;$$;

create function public.two_way_recruiting_threads(project uuid) returns bigint
language sql stable set search_path='' as $$
  select count(distinct a.conversation_id)
  from public.project_applications a join public.project_roles r on r.id=a.role_id
    join public.projects p on p.id=r.project_id
  where p.id=project and p.owner_id=auth.uid()
    and exists(select from public.messages m where m.conversation_id=a.conversation_id and m.sender_id=p.owner_id and m.created_at>=a.conversation_started_at)
    and exists(select from public.messages m where m.conversation_id=a.conversation_id and m.sender_id=a.applicant_id and m.created_at>=a.conversation_started_at)
$$;
revoke all on function public.add_project_role(uuid,text,text[],text), public.close_project_role(uuid),
  public.apply_to_project_role(uuid,text,text), public.review_project_application(uuid,text), public.two_way_recruiting_threads(uuid) from public,anon;
grant execute on function public.add_project_role(uuid,text,text[],text), public.close_project_role(uuid),
  public.apply_to_project_role(uuid,text,text), public.review_project_application(uuid,text), public.two_way_recruiting_threads(uuid) to authenticated;
commit;
