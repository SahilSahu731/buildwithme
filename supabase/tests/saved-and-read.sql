begin;
insert into auth.users(id,email) values
  ('18000000-0000-4000-8000-000000000001','library@example.test'),
  ('18000000-0000-4000-8000-000000000002','other-reader@example.test');

insert into public.posts(id,author_id,content,created_at)
select ('18000000-0000-4000-8444-' || lpad(n::text,12,'0'))::uuid,
  '18000000-0000-4000-8000-000000000001', 'Saved fixture ' || n,
  '2026-01-01 00:00:00+00'::timestamptz + n*interval '1 minute'
from generate_series(1,130) n;
insert into public.bookmarks(user_id,post_id)
select '18000000-0000-4000-8000-000000000001',id from public.posts where content like 'Saved fixture %' and created_at <= '2026-01-01 00:25:00+00';
insert into public.post_likes(post_id,user_id) values ('18000000-0000-4000-8444-000000000001','18000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub='18000000-0000-4000-8000-000000000001';
do $$
declare first_page public.posts; cutoff public.posts; next_page public.posts;
begin
  if (select count(*) from public.bookmarked_posts_page()) <> 21 then raise exception 'Missing saved posts beyond the public feed'; end if;
  select * into first_page from public.bookmarked_posts_page('popular') limit 1;
  if first_page.content <> 'Saved fixture 1' then raise exception 'Popular ranking lost'; end if;
  select * into cutoff from public.bookmarked_posts_page() offset 19 limit 1;
  select * into next_page from public.bookmarked_posts_page('recent',0,cutoff.created_at,cutoff.id) limit 1;
  if next_page.content <> 'Saved fixture 5' then raise exception 'Cursor skipped or duplicated a saved post'; end if;
  perform public.mark_notifications_read(array['message:a','like:b']);
  perform public.mark_notifications_read(array['message:a','upvote:c']);
  if (select item_keys from public.notification_reads) <> array['like:b','message:a','upvote:c'] then raise exception 'Read history lost'; end if;
end $$;

set local request.jwt.claim.sub='18000000-0000-4000-8000-000000000002';
do $$
begin
  if exists(select from public.bookmarked_posts_page()) or exists(select from public.notification_reads)
    then raise exception 'Private collection crossed accounts'; end if;
end $$;
rollback;
