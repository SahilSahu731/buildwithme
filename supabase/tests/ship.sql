-- Disposable database only. Ship week goals, cheers and trial sprints.
begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-8000-000000000021','shipper@example.test'),
 ('00000000-0000-4000-8000-000000000022','partner@example.test'),
 ('00000000-0000-4000-8000-000000000023','stranger@example.test');
insert into public.projects(id,owner_id,name,tagline) values
 ('10000000-0000-4000-8000-000000000020','00000000-0000-4000-8000-000000000021','Ship project','Shipping weekly');
create function private.ship_assert(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'Ship assertion failed: %', label; end if; end;$$;
grant execute on function private.ship_assert(boolean,text) to authenticated;
set local role authenticated;

-- A builder commits to goals for the current week, up to five.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000021';
select public.add_ship_goal('Ship the onboarding flow','10000000-0000-4000-8000-000000000020');
select public.add_ship_goal('Write the launch post');
select public.add_ship_goal('Fix the billing bug');
select public.add_ship_goal('Record a demo video');
select public.add_ship_goal('Email ten users');
select private.ship_assert((select count(*)=5 from public.ship_goals where user_id=auth.uid()
  and week=date_trunc('week', now() at time zone 'utc')::date), 'five goals this week');
do $$ begin
  begin perform public.add_ship_goal('A sixth goal'); raise exception 'Sixth goal accepted';
  exception when invalid_parameter_value then null; end;
end $$;

-- Only your own projects can be attached; only you can update your goals.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000023';
do $$ begin
  begin perform public.add_ship_goal('Borrow a project','10000000-0000-4000-8000-000000000020'); raise exception 'Foreign project attached';
  exception when insufficient_privilege then null; end;
  begin perform public.set_ship_goal((select id from public.ship_goals where text='Fix the billing bug'),'shipped'); raise exception 'Foreign goal updated';
  exception when insufficient_privilege then null; end;
  begin perform public.toggle_ship_cheer((select id from public.ship_goals where text='Fix the billing bug')); raise exception 'Cheered a planned goal';
  exception when insufficient_privilege then null; end;
end $$;

-- Shipping with proof, then cheers from others but not yourself.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000021';
select public.set_ship_goal((select id from public.ship_goals where text='Fix the billing bug'),'shipped','https://example.com/fix');
select private.ship_assert((select proof_url='https://example.com/fix' and done_at is not null from public.ship_goals where text='Fix the billing bug'), 'proof saved');
do $$ begin
  begin perform public.toggle_ship_cheer((select id from public.ship_goals where text='Fix the billing bug')); raise exception 'Self cheer accepted';
  exception when insufficient_privilege then null; end;
  begin perform public.set_ship_goal((select id from public.ship_goals where text='Fix the billing bug'),'shipped','javascript:alert(1)'); raise exception 'Unsafe proof accepted';
  exception when check_violation then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000023';
select public.toggle_ship_cheer((select id from public.ship_goals where text='Fix the billing bug'));
select private.ship_assert((select count(*)=1 from public.ship_cheers), 'cheer recorded');
select public.toggle_ship_cheer((select id from public.ship_goals where text='Fix the billing bug'));
select private.ship_assert((select count(*)=0 from public.ship_cheers), 'cheer toggled off');
select public.toggle_ship_cheer((select id from public.ship_goals where text='Fix the billing bug'));
-- Un-shipping takes the cheers back.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000021';
select public.set_ship_goal((select id from public.ship_goals where text='Fix the billing bug'),'missed');
select private.ship_assert((select count(*)=0 from public.ship_cheers), 'unship clears cheers');
select private.ship_assert((select proof_url is null from public.ship_goals where text='Fix the billing bug'), 'unship clears proof');
select public.delete_ship_goal((select id from public.ship_goals where text='Email ten users'));

-- Trial sprints: invite, no duplicates, only the partner answers.
select public.invite_sprint('00000000-0000-4000-8000-000000000022','Two-week test','Let us see if we can ship a feature together.');
do $$ begin
  begin perform public.invite_sprint('00000000-0000-4000-8000-000000000022','Again','A duplicate sprint invite.'); raise exception 'Duplicate sprint accepted';
  exception when invalid_parameter_value then null; end;
  begin perform public.invite_sprint(auth.uid(),'Solo','Sprinting with myself.'); raise exception 'Self sprint accepted';
  exception when insufficient_privilege then null; end;
  begin perform public.add_ship_goal('Sprint goal early',null,(select id from public.sprints)); raise exception 'Goal on an invited sprint';
  exception when insufficient_privilege then null; end;
  begin perform public.answer_sprint((select id from public.sprints),true); raise exception 'Owner accepted own invite';
  exception when insufficient_privilege then null; end;
end $$;
-- Invitations are private to the pair.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000023';
select private.ship_assert((select count(*)=0 from public.sprints), 'invite hidden from others');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000022';
select private.ship_assert(public.answer_sprint((select id from public.sprints),true) is not null, 'accept opens a thread');
select private.ship_assert((select status='active' and ends_on=starts_on+13 and conversation_id is not null from public.sprints), 'sprint active for two weeks');
select private.ship_assert((select count(*)=2 from public.conversation_members m join public.sprints s on s.conversation_id=m.conversation_id), 'both members in thread');
select public.add_ship_goal('Shared sprint goal',null,(select id from public.sprints));
-- Running sprints are public proof.
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000023';
select private.ship_assert((select count(*)=1 from public.sprints), 'active sprint visible');
do $$ begin
  begin perform public.complete_sprint((select id from public.sprints)); raise exception 'Outsider completed sprint';
  exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000021';
select public.complete_sprint((select id from public.sprints));
select private.ship_assert((select status='completed' from public.sprints), 'sprint completed');

-- Direct writes are closed; everything goes through the RPCs.
do $$ begin
  begin insert into public.ship_goals(user_id,week,text) values(auth.uid(),date_trunc('week',now())::date,'Direct insert'); raise exception 'Direct insert accepted';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
