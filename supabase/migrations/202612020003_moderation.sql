begin;

create table private.builder_blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  primary key (blocker, blocked), check (blocker <> blocked)
);
create index builder_blocks_reverse on private.builder_blocks(blocked, blocker);
create table private.moderators (user_id uuid primary key references public.profiles on delete cascade);
create table private.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles on delete cascade,
  subject uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('profile','post','comment','project','message')),
  target uuid not null,
  excerpt text not null,
  reason text not null check (char_length(btrim(reason)) between 5 and 1000),
  status text not null default 'pending' check(status in ('pending','dismiss','warn','remove')),
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz, created_at timestamptz not null default now()
);
create index abuse_reports_queue on private.abuse_reports(created_at,id) where status='pending';
create unique index abuse_reports_duplicate on private.abuse_reports(reporter,kind,target) where status='pending';
alter table private.builder_blocks enable row level security;
alter table private.moderators enable row level security;
alter table private.abuse_reports enable row level security;
revoke all on private.builder_blocks, private.moderators, private.abuse_reports from public,anon,authenticated;
create trigger reports_rate_limit before insert on private.abuse_reports for each row execute function private.limit_content_writes();

create function private.can_interact(other uuid) returns boolean
language sql security definer stable set search_path='' as $$
  select not exists (select 1 from private.builder_blocks b
    where (b.blocker=auth.uid() and b.blocked=other) or (b.blocked=auth.uid() and b.blocker=other));
$$;
revoke all on function private.can_interact(uuid) from public;
grant execute on function private.can_interact(uuid) to authenticated;
create or replace function private.recruiting_can_interact(other uuid) returns boolean
language sql stable set search_path='' as $$ select private.can_interact(other); $$;

create policy block_profiles on public.profiles as restrictive for select to authenticated using(private.can_interact(id));
create policy block_posts on public.posts as restrictive for select to authenticated using(private.can_interact(author_id));
create policy block_projects on public.projects as restrictive for select to authenticated using(private.can_interact(owner_id));
create policy block_memberships on public.project_members as restrictive for select to authenticated using(private.can_interact(user_id));
create policy block_matches on public.matching_preferences as restrictive for select to authenticated using(private.can_interact(user_id));
create policy block_connections on public.connections as restrictive for select to authenticated using(private.can_interact(sender_id) and private.can_interact(recipient_id));
create policy block_comments on public.comments as restrictive for select to authenticated using(private.can_interact(author_id) and exists(select 1 from public.posts p where p.id=post_id));
create policy block_comment_contact on public.comments as restrictive for insert to authenticated with check(exists(select 1 from public.posts p where p.id=post_id));
create policy block_likes on public.post_likes as restrictive for select to authenticated using(private.can_interact(user_id));
create policy block_liking on public.post_likes as restrictive for insert to authenticated with check(exists(select 1 from public.posts p where p.id=post_id));
create policy block_votes on public.project_upvotes as restrictive for select to authenticated using(private.can_interact(user_id));
create policy block_voting on public.project_upvotes as restrictive for insert to authenticated with check(exists(select 1 from public.projects p where p.id=project_id));
create policy block_saving on public.bookmarks as restrictive for insert to authenticated with check(exists(select 1 from public.posts p where p.id=post_id));

create or replace function private.is_conversation_member(conversation uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.conversations c where c.id=conversation
    and auth.uid() in (c.participant_low,c.participant_high)
    and private.can_interact(c.participant_low) and private.can_interact(c.participant_high));
$$;
-- Connection RPCs run with owner privileges. Check blocks on their underlying writes too.
create function private.check_connection_block() returns trigger language plpgsql set search_path='' as $$
begin
  if not private.can_interact(new.sender_id) or not private.can_interact(new.recipient_id) then
    raise exception 'This connection is unavailable' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function private.check_connection_block() from public;
create trigger check_connection_block before insert or update of status on public.connections for each row execute function private.check_connection_block();

create function public.safety_summary(include_queue boolean default false) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
   'moderator', exists(select 1 from private.moderators where user_id=auth.uid()),
   'blocked', coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) order by p.name)
      from private.builder_blocks b join public.profiles p on p.id=b.blocked where b.blocker=auth.uid()),'[]'::jsonb),
   'reports', coalesce((select jsonb_agg(to_jsonb(queue) order by queue."createdAt", queue.id) from
     (select id, kind, target as "targetId", subject as "ownerId", excerpt, reason, created_at as "createdAt"
      from private.abuse_reports where include_queue and status='pending' and exists(select 1 from private.moderators where user_id=auth.uid())
      order by created_at,id limit 50) queue),'[]'::jsonb),
   'warnings', coalesce((select jsonb_agg(to_jsonb(w)) from (select id,kind,reviewed_at as "createdAt"
      from private.abuse_reports where subject=auth.uid() and status='warn' order by reviewed_at desc limit 20) w),'[]'::jsonb)
 );
$$;

create function public.set_builder_block(target_id uuid, should_block boolean) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
  if actor is null or target_id is null or target_id=actor or should_block is null then
    raise exception 'Choose another builder' using errcode='22023';
  end if;
  if should_block then
    insert into private.builder_blocks(blocker,blocked) values(actor,target_id) on conflict do nothing;
  else
    delete from private.builder_blocks where blocker=actor and blocked=target_id;
  end if;
end;
$$;

create function public.report_abuse(target_kind text, target_id uuid, explanation text) returns void
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); owner_id uuid; content text;
begin
  if actor is null then raise exception 'Authentication required' using errcode='28000'; end if;
  case target_kind
    when 'profile' then select p.id,concat_ws(' · ',p.name,p.role,p.bio) into owner_id,content from public.profiles p where p.id=target_id;
    when 'post' then select p.author_id,p.content into owner_id,content from public.posts p where p.id=target_id;
    when 'comment' then select c.author_id,c.content into owner_id,content from public.comments c join public.posts p on p.id=c.post_id where c.id=target_id and private.can_interact(p.author_id);
    when 'project' then select p.owner_id,concat_ws(' · ',p.name,p.tagline,p.description) into owner_id,content from public.projects p where p.id=target_id;
    when 'message' then select m.sender_id,m.content into owner_id,content from public.messages m where m.id=target_id and private.is_conversation_member(m.conversation_id);
    else raise exception 'Unknown report type' using errcode='22023';
  end case;
  if owner_id is null or owner_id=actor or not private.can_interact(owner_id) then raise exception 'Item unavailable' using errcode='42501'; end if;
  insert into private.abuse_reports(reporter,subject,kind,target,excerpt,reason)
    values(actor,owner_id,target_kind,target_id,left(content,1200),btrim(explanation))
    on conflict (reporter,kind,target) where status='pending' do nothing;
end;
$$;

create function public.review_abuse(report_id uuid, decision text) returns void
language plpgsql security definer set search_path='' as $$
declare report private.abuse_reports;
begin
  if not exists(select 1 from private.moderators where user_id=auth.uid()) then raise exception 'Moderator access required' using errcode='42501'; end if;
  if decision is null or decision not in ('dismiss','warn','remove') then raise exception 'Unknown decision' using errcode='22023'; end if;
  select * into strict report from private.abuse_reports where id=report_id for update;
  if report.status<>'pending' then return; end if;
  if decision='remove' then
    case report.kind
      when 'post' then delete from public.posts where id=report.target;
      when 'comment' then delete from public.comments where id=report.target;
      when 'message' then delete from public.messages where id=report.target;
      when 'project' then delete from public.projects where id=report.target;
      else raise exception 'Choose a profile warning or dismissal' using errcode='22023';
    end case;
    update private.abuse_reports set status=decision,reviewed_by=auth.uid(),reviewed_at=now()
      where kind=report.kind and target=report.target and status='pending';
  else
    update private.abuse_reports set status=decision,reviewed_by=auth.uid(),reviewed_at=now() where id=report_id;
  end if;
end;
$$;

create function public.delete_my_account(confirmation text) returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or confirmation is distinct from 'DELETE' then raise exception 'Confirmation required' using errcode='22023'; end if;
  delete from auth.users where id=auth.uid();
end;
$$;
revoke all on function public.safety_summary(boolean),public.set_builder_block(uuid,boolean),public.report_abuse(text,uuid,text),public.review_abuse(uuid,text),public.delete_my_account(text) from public, anon;
grant execute on function public.safety_summary(boolean),public.set_builder_block(uuid,boolean),public.report_abuse(text,uuid,text),public.review_abuse(uuid,text),public.delete_my_account(text) to authenticated;
commit;
