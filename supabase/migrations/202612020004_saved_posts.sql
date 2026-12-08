-- Page the authenticated builder's own collection, including posts outside the feed.
create index bookmarks_by_builder_idx on public.bookmarks(user_id, post_id);
create function public.bookmarked_posts_page(
  sort_by text default 'recent',
  before_likes bigint default 0,
  before_time timestamptz default null,
  before_id uuid default null
) returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.*
  from public.bookmarks b
  join public.posts p on p.id = b.post_id
  cross join lateral (
    select case when sort_by = 'popular'
      then (select count(*) from public.post_likes l where l.post_id = p.id)
      else 0 end as score
  ) ranking
  where b.user_id = (select auth.uid())
    and (before_time is null or (ranking.score, p.created_at, p.id) <
         (case when sort_by = 'popular' then before_likes else 0 end, before_time, before_id))
  order by ranking.score desc, p.created_at desc, p.id desc
  limit 21
$$;
revoke all on function public.bookmarked_posts_page(text,bigint,timestamptz,uuid) from public, anon;
grant execute on function public.bookmarked_posts_page(text,bigint,timestamptz,uuid) to authenticated;
