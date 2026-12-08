begin;

create table public.matching_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  offers text[] not null check(cardinality(offers) between 1 and 10 and private.valid_labels(offers,10)),
  wants text[] not null check(cardinality(wants) between 1 and 10 and private.valid_labels(wants,10)),
  hours smallint not null check(hours between 1 and 80),
  timezone text not null default '' check(char_length(timezone)<=80),
  available boolean not null default false
);
create table public.builder_selections (
  user_id uuid not null references public.profiles(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  selection text not null check(selection in ('shortlist','pass')),
  primary key(user_id,builder_id), check(user_id<>builder_id)
);
create table public.builder_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  primary key(user_id,builder_id), check(user_id<>builder_id)
);
create table public.project_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  primary key(user_id,project_id)
);
alter table public.matching_preferences enable row level security;
alter table public.builder_selections enable row level security;
alter table public.builder_follows enable row level security;
alter table public.project_follows enable row level security;
revoke all on public.matching_preferences, public.builder_selections, public.builder_follows, public.project_follows from public, anon, authenticated;
grant select, insert, delete on public.matching_preferences, public.builder_selections, public.builder_follows, public.project_follows to authenticated;
grant update on public.matching_preferences, public.builder_selections to authenticated;
create policy matching_own on public.matching_preferences for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy matching_directory on public.matching_preferences for select to authenticated using(available and exists(select 1 from public.profiles p where p.id=user_id));
create policy selections_own on public.builder_selections for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=builder_id));
create policy builder_follows_own on public.builder_follows for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=builder_id));
create policy project_follows_own on public.project_follows for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.projects p where p.id=project_id));
create function public.followed_posts_page(
  sort_by text default 'recent', before_likes bigint default 0,
  before_time timestamptz default null, before_id uuid default null
) returns setof public.posts language sql stable security invoker set search_path='' as $$
  select p.* from public.posts p
  cross join lateral (select case when sort_by='popular' then (select count(*) from public.post_likes l where l.post_id=p.id) else 0 end as score) r
  where (exists(select 1 from public.builder_follows f where f.user_id=(select auth.uid()) and f.builder_id=p.author_id)
    or exists(select 1 from public.project_follows f where f.user_id=(select auth.uid()) and f.project_id=p.project_id))
    and (before_time is null or (r.score,p.created_at,p.id)<(case when sort_by='popular' then before_likes else 0 end,before_time,before_id))
  order by r.score desc,p.created_at desc,p.id desc limit 21
$$;
revoke all on function public.followed_posts_page(text,bigint,timestamptz,uuid) from public,anon;
grant execute on function public.followed_posts_page(text,bigint,timestamptz,uuid) to authenticated;

-- Query the full directory while returning a single page of visible builders.
create function public.discovery_builders_page(matches_only boolean default true, search_term text default '', role_terms text[] default '{}', open_only boolean default false, page_offset integer default 0)
returns setof public.profiles language sql stable security invoker set search_path='' as $$
  select p.* from public.profiles p
  left join public.matching_preferences candidate on candidate.user_id=p.id
  left join public.matching_preferences viewer on viewer.user_id=(select auth.uid())
  cross join lateral (select lower(concat_ws(' ',p.name,p.username,p.role,p.bio,array_to_string(p.skills,' '),array_to_string(candidate.offers,' '),array_to_string(candidate.wants,' '))) as haystack) search
  where p.id<>(select auth.uid())
    and (not matches_only or (candidate.available and not exists(select from public.builder_selections s where s.user_id=(select auth.uid()) and s.builder_id=p.id)
      and not exists(select from public.connections c where c.status in ('pending','accepted') and (c.sender_id=p.id and c.recipient_id=(select auth.uid()) or c.recipient_id=p.id and c.sender_id=(select auth.uid())))))
    and (not open_only or candidate.available)
    and strpos(search.haystack,lower(search_term))>0
    and (cardinality(role_terms)=0 or exists(select from unnest(role_terms) t where strpos(search.haystack,lower(t))>0))
  order by case when matches_only and viewer.user_id is not null then
    (case when exists(select from unnest(candidate.offers) a join unnest(viewer.wants) b on lower(a)=lower(b)) then 4 else 0 end)
    +(case when exists(select from unnest(candidate.wants) a join unnest(viewer.offers) b on lower(a)=lower(b)) then 4 else 0 end)
    +(case when abs(candidate.hours-viewer.hours)<=2 then 1 else 0 end)
    +(case when candidate.timezone<>'' and lower(candidate.timezone)=lower(viewer.timezone) then 1 else 0 end)
    else 0 end desc, lower(p.name),p.id
  limit 21 offset greatest(0,least(page_offset,2000000))
$$;
revoke all on function public.discovery_builders_page(boolean,text,text[],boolean,integer) from public,anon;
grant execute on function public.discovery_builders_page(boolean,text,text[],boolean,integer) to authenticated;
create function public.builder_projects_page(builder uuid,page_offset integer default 0)
returns setof public.projects language sql stable security invoker set search_path='' as $$
  select p.* from public.projects p where p.owner_id=builder or exists(select from public.project_members m where m.user_id=builder and m.project_id=p.id)
  order by p.created_at desc,p.id desc limit 13 offset greatest(0,least(page_offset,1200000))
$$;
revoke all on function public.builder_projects_page(uuid,integer) from public;
grant execute on function public.builder_projects_page(uuid,integer) to anon,authenticated;
commit;
