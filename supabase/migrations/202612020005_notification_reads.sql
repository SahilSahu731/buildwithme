-- Keep dismissal history private and bounded per account. Concurrent devices merge their IDs.
create table public.notification_reads (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  item_keys text[] not null check (cardinality(item_keys) <= 500)
);
alter table public.notification_reads enable row level security;
revoke all on public.notification_reads from public, anon, authenticated;
grant select on public.notification_reads to authenticated;
create policy notification_reads_own on public.notification_reads for select to authenticated using (user_id=(select auth.uid()));

create function private.merge_read_keys(previous_keys text[], new_keys text[]) returns text[]
language sql immutable set search_path='' as $$
  select coalesce(array_agg(k order by pos), array[]::text[]) from (
    select k, max(i) as pos from unnest(previous_keys || new_keys) with ordinality as t(k,i)
    group by k order by max(i) desc limit 500
  ) recent
$$;
create function public.mark_notifications_read(keys_to_mark text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or keys_to_mark is null or cardinality(keys_to_mark) not between 1 and 100
    or exists (select 1 from unnest(keys_to_mark) k where k is null or length(k) not between 1 and 180)
    then raise exception 'Invalid notification selection' using errcode='22023'; end if;
  insert into public.notification_reads(user_id,item_keys)
  values (auth.uid(),private.merge_read_keys(array[]::text[],keys_to_mark))
  on conflict (user_id) do update
    set item_keys=private.merge_read_keys(public.notification_reads.item_keys,excluded.item_keys);
end $$;
revoke all on function private.merge_read_keys(text[],text[]), public.mark_notifications_read(text[]) from public,anon,authenticated;
grant execute on function public.mark_notifications_read(text[]) to authenticated;
