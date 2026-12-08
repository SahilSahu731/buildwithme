-- Feedback swap: builders ask one specific question about their product and
-- review each other's in a structured way. Reviewing earns credits, asking
-- spends them (the first request is free), and makers rate each review so only
-- helpful ones keep their credit. Reviews stay between maker and reviewer; the
-- public only sees counts. All writes go through RPCs.
begin;

create table public.swap_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 60),
  url text not null check (char_length(url) <= 2048 and url ~* '^https?://[^[:space:]]+$'),
  ask text not null check (char_length(btrim(ask)) between 10 and 280),
  focus text not null check (focus in ('first-impression','onboarding','landing-page','pricing','usability')),
  status text not null default 'open' check (status in ('open','closed')),
  review_count integer not null default 0 check (review_count between 0 and 3),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'closed') = (closed_at is not null))
);
create table public.swap_reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.swap_requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  expected text not null check (char_length(btrim(expected)) between 20 and 600),
  stuck text not null check (char_length(btrim(stuck)) between 30 and 1000),
  change text not null check (char_length(btrim(change)) between 20 and 600),
  verdict text not null check (verdict in ('yes','maybe','no')),
  minutes integer not null check (minutes between 1 and 120),
  rating text check (rating in ('helpful','unhelpful')),
  thanks text check (thanks is null or char_length(thanks) <= 280),
  created_at timestamptz not null default now(),
  rated_at timestamptz,
  unique (request_id, reviewer_id),
  check ((rating is null) = (rated_at is null))
);
create index swap_requests_owner_idx on public.swap_requests(owner_id, status);
create index swap_requests_open_idx on public.swap_requests(status, review_count, created_at);
create index swap_reviews_reviewer_idx on public.swap_reviews(reviewer_id);

alter table public.swap_requests enable row level security;
alter table public.swap_reviews enable row level security;
revoke all on public.swap_requests, public.swap_reviews from public, anon, authenticated;
grant select on public.swap_requests, public.swap_reviews to authenticated;

-- Cross-table checks run as definer so the two policies don't recurse.
create function private.swap_reviewed_by_me(request uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (select from public.swap_reviews where request_id = request and reviewer_id = auth.uid())
$$;
create function private.swap_owned_by_me(request uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (select from public.swap_requests where id = request and owner_id = auth.uid())
$$;
revoke all on function private.swap_reviewed_by_me(uuid), private.swap_owned_by_me(uuid) from public;
grant execute on function private.swap_reviewed_by_me(uuid), private.swap_owned_by_me(uuid) to authenticated;

-- Open requests are public to builders you can interact with; closed ones stay
-- visible to their owner and to the people who reviewed them.
create policy swap_requests_read on public.swap_requests for select to authenticated using (
  owner_id = auth.uid()
  or (status = 'open' and private.recruiting_can_interact(owner_id))
  or private.swap_reviewed_by_me(id)
);
-- A review is a private conversation between the reviewer and the maker.
create policy swap_reviews_read on public.swap_reviews for select to authenticated using (
  reviewer_id = auth.uid()
  or private.swap_owned_by_me(request_id)
);

create trigger swap_requests_rate_limit before insert on public.swap_requests for each row execute function private.limit_content_writes();
create trigger swap_reviews_rate_limit before insert on public.swap_reviews for each row execute function private.limit_content_writes();

create function public.create_swap_request(req_title text, req_url text, req_ask text, req_focus text, project uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); posted integer; earned integer; created uuid;
begin
  if actor is null then raise exception 'Sign in to ask for feedback.' using errcode='42501'; end if;
  -- Serialise each builder's requests so credits can't be spent twice.
  perform 1 from public.profiles where id = actor for update;
  if exists (select from public.swap_requests where owner_id = actor and status = 'open') then
    raise exception 'You already have a request open. Close it or wait for its reviews.' using errcode='22023';
  end if;
  select count(*) into posted from public.swap_requests where owner_id = actor;
  select count(*) into earned from public.swap_reviews
    where reviewer_id = actor and rating is distinct from 'unhelpful';
  if posted > 0 and earned - (posted - 1) * 2 < 2 then
    raise exception 'Review more products to earn your next request.' using errcode='22023';
  end if;
  if project is not null and not exists (
    select from public.projects p where p.id = project and (p.owner_id = actor
      or exists (select from public.project_members m where m.project_id = p.id and m.user_id = actor))
  ) then
    raise exception 'Pick one of your own projects.' using errcode='42501';
  end if;
  insert into public.swap_requests(owner_id, project_id, title, url, ask, focus)
    values (actor, project, btrim(req_title), btrim(req_url), btrim(req_ask), req_focus)
    returning id into created;
  return created;
end;$$;

create function public.close_swap_request(target uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.swap_requests set status = 'closed', closed_at = now()
    where id = target and owner_id = auth.uid() and status = 'open';
  if not found then raise exception 'This request is already closed.' using errcode='42501'; end if;
end;$$;

create function public.submit_swap_review(target uuid, r_expected text, r_stuck text, r_change text, r_verdict text, r_minutes integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); request public.swap_requests; created uuid;
begin
  -- Lock the request so only three reviews can ever land.
  select * into request from public.swap_requests where id = target for update;
  if actor is null or request.id is null or request.status <> 'open'
    or request.review_count >= 3 then
    raise exception 'This request has closed. Pick another one.' using errcode='22023';
  end if;
  if request.owner_id = actor then
    raise exception 'Swap with someone else. You can''t review your own.' using errcode='42501';
  end if;
  if not private.recruiting_can_interact(request.owner_id) then
    raise exception 'This request is not available.' using errcode='42501';
  end if;
  if exists (select from public.swap_reviews where request_id = target and reviewer_id = actor) then
    raise exception 'You already reviewed this one.' using errcode='22023';
  end if;
  insert into public.swap_reviews(request_id, reviewer_id, expected, stuck, change, verdict, minutes)
    values (target, actor, btrim(r_expected), btrim(r_stuck), btrim(r_change), r_verdict, r_minutes)
    returning id into created;
  update public.swap_requests set
    review_count = review_count + 1,
    status = case when review_count + 1 >= 3 then 'closed' else status end,
    closed_at = case when review_count + 1 >= 3 then now() else closed_at end
    where id = target;
  return created;
end;$$;

create function public.rate_swap_review(target uuid, is_helpful boolean, thanks_note text default null)
returns void language plpgsql security definer set search_path='' as $$
begin
  if is_helpful is null then raise exception 'Choose helpful or not.' using errcode='22023'; end if;
  update public.swap_reviews r set
    rating = case when is_helpful then 'helpful' else 'unhelpful' end,
    thanks = nullif(btrim(thanks_note), ''),
    rated_at = now()
  where r.id = target and r.rating is null
    and exists (select from public.swap_requests q where q.id = r.request_id and q.owner_id = auth.uid());
  if not found then raise exception 'Only the maker can rate a review, once.' using errcode='42501'; end if;
end;$$;

-- Public reputation: how many reviews each builder gave and how makers rated
-- them. Counts only; the reviews themselves stay private.
create function public.swap_reputation()
returns table(user_id uuid, given bigint, helpful bigint, unhelpful bigint)
language sql stable security definer set search_path='' as $$
  select r.reviewer_id, count(*), count(*) filter (where r.rating = 'helpful'),
    count(*) filter (where r.rating = 'unhelpful')
  from public.swap_reviews r
  where auth.uid() is not null
    and (r.reviewer_id = auth.uid() or private.recruiting_can_interact(r.reviewer_id))
  group by r.reviewer_id
  order by 3 desc, 2 desc
  limit 100
$$;

revoke all on function public.create_swap_request(text,text,text,text,uuid), public.close_swap_request(uuid),
  public.submit_swap_review(uuid,text,text,text,text,integer), public.rate_swap_review(uuid,boolean,text),
  public.swap_reputation() from public, anon;
grant execute on function public.create_swap_request(text,text,text,text,uuid), public.close_swap_request(uuid),
  public.submit_swap_review(uuid,text,text,text,text,integer), public.rate_swap_review(uuid,boolean,text),
  public.swap_reputation() to authenticated;
commit;
