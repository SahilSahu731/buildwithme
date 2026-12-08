-- Disposable database only. Feedback swap requests, reviews, credits and privacy.
begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-8000-000000000031','maker@example.test'),
 ('00000000-0000-4000-8000-000000000032','reviewer-a@example.test'),
 ('00000000-0000-4000-8000-000000000033','reviewer-b@example.test'),
 ('00000000-0000-4000-8000-000000000034','reviewer-c@example.test'),
 ('00000000-0000-4000-8000-000000000035','late@example.test');
insert into public.projects(id,owner_id,name,tagline) values
 ('10000000-0000-4000-8000-000000000030','00000000-0000-4000-8000-000000000031','Swap project','Needs honest eyes');
create function private.swap_assert(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'Swap assertion failed: %', label; end if; end;$$;
grant execute on function private.swap_assert(boolean,text) to authenticated;
create function private.review_as(who uuid) returns uuid language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', who::text, true);
  return public.submit_swap_review(
    (select id from public.swap_requests where title='Swap project'),
    'I expected a dashboard with sample data first.',
    'The sign-up form rejected my password without saying why it failed.',
    'Show password rules before I type them in.', 'maybe', 10);
end;$$;
grant execute on function private.review_as(uuid) to authenticated;
set local role authenticated;

-- The first request is free; a second open one is refused.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
select public.create_swap_request('Swap project','https://example.com/app','Can you sign up and reach the dashboard?','onboarding','10000000-0000-4000-8000-000000000030');
do $$ begin
  begin perform public.create_swap_request('Another','https://example.com/b','Second request while one is open','pricing'); raise exception 'Second open request accepted';
  exception when invalid_parameter_value then null; end;
end $$;

-- Others can see the open request; unsafe links and foreign projects are refused.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000035';
select private.swap_assert((select count(*)=1 from public.swap_requests), 'open request visible');
do $$ begin
  begin perform public.create_swap_request('Bad link','javascript:alert(1)','Is this link safe to click?','pricing'); raise exception 'Unsafe url accepted';
  exception when check_violation then null; end;
  begin perform public.create_swap_request('Borrowed','https://example.com/x','Is this my project or not?','pricing','10000000-0000-4000-8000-000000000030'); raise exception 'Foreign project accepted';
  exception when insufficient_privilege then null; end;
end $$;

-- Makers can't review themselves; short, lazy reviews are refused.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
do $$ begin
  begin perform private.review_as('00000000-0000-4000-8000-000000000031'); raise exception 'Self review accepted';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000032';
do $$ begin
  begin perform public.submit_swap_review((select id from public.swap_requests where title='Swap project'),'Looks good','Nothing','Nothing','yes',1); raise exception 'Lazy review accepted';
  exception when check_violation then null; end;
end $$;

-- One review each, three in all, then the request closes itself.
select private.review_as('00000000-0000-4000-8000-000000000032');
do $$ begin
  begin perform private.review_as('00000000-0000-4000-8000-000000000032'); raise exception 'Duplicate review accepted';
  exception when invalid_parameter_value then null; end;
end $$;
select private.review_as('00000000-0000-4000-8000-000000000033');
select private.review_as('00000000-0000-4000-8000-000000000034');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
select private.swap_assert((select status='closed' and review_count=3 and closed_at is not null from public.swap_requests where title='Swap project'), 'closes after three');
do $$ begin
  begin perform private.review_as('00000000-0000-4000-8000-000000000035'); raise exception 'Fourth review accepted';
  exception when invalid_parameter_value then null; end;
end $$;

-- Reviews are private to the maker and each reviewer.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
select private.swap_assert((select count(*)=3 from public.swap_reviews), 'maker sees all reviews');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000032';
select private.swap_assert((select count(*)=1 from public.swap_reviews), 'reviewer sees own review');
select private.swap_assert((select count(*)=1 from public.swap_requests), 'reviewer still sees the closed request');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000035';
select private.swap_assert((select count(*)=0 from public.swap_reviews), 'outsider sees no reviews');
select private.swap_assert((select count(*)=0 from public.swap_requests), 'outsider cannot see closed request');

-- Only the maker rates, once.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000032';
do $$ begin
  begin perform public.rate_swap_review((select id from public.swap_reviews limit 1), true); raise exception 'Reviewer rated own review';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
select public.rate_swap_review((select id from public.swap_reviews where reviewer_id='00000000-0000-4000-8000-000000000032'), true, 'Fixed the password rules!');
select public.rate_swap_review((select id from public.swap_reviews where reviewer_id='00000000-0000-4000-8000-000000000033'), false);
do $$ begin
  begin perform public.rate_swap_review((select id from public.swap_reviews where reviewer_id='00000000-0000-4000-8000-000000000032'), false); raise exception 'Re-rating accepted';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000032';
select private.swap_assert((select rating='helpful' and thanks='Fixed the password rules!' from public.swap_reviews), 'reviewer sees rating and thanks');

-- Reputation is public as counts only.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000035';
select private.swap_assert((select helpful=1 and given=1 from public.swap_reputation() where user_id='00000000-0000-4000-8000-000000000032'), 'helpful counted');
select private.swap_assert((select unhelpful=1 from public.swap_reputation() where user_id='00000000-0000-4000-8000-000000000033'), 'unhelpful counted');

-- After the free first request, the next one needs two earned credits.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
do $$ begin
  begin perform public.create_swap_request('Round two','https://example.com/2','Is the new onboarding any better?','onboarding'); raise exception 'Unpaid request accepted';
  exception when invalid_parameter_value then null; end;
end $$;
-- Reviewer A has one helpful credit and posts a free first request; B, whose
-- only review was rated unhelpful, also gets the free first.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000032';
select public.create_swap_request('A first','https://example.com/a','Would you pay for this, honestly?','pricing');
select public.close_swap_request((select id from public.swap_requests where title='A first'));
do $$ begin
  begin perform public.create_swap_request('A second','https://example.com/a2','Second ask with one credit only','pricing'); raise exception 'Second request with one credit accepted';
  exception when invalid_parameter_value then null; end;
  begin perform public.close_swap_request((select id from public.swap_requests where title='A first')); raise exception 'Closed twice';
  exception when insufficient_privilege then null; end;
end $$;

-- Writes only through the functions.
do $$ begin
  begin insert into public.swap_reviews(request_id,reviewer_id,expected,stuck,change,verdict,minutes)
    values ((select id from public.swap_requests where title='A first'),'00000000-0000-4000-8000-000000000032',repeat('x',30),repeat('x',40),repeat('x',30),'yes',5);
    raise exception 'Direct insert accepted';
  exception when insufficient_privilege then null; end;
  begin update public.swap_requests set review_count=0; raise exception 'Direct update accepted';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
