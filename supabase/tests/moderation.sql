begin;
create function private.check_safety(ok boolean, detail text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'Failed: %',detail; end if;end;$$;
create function private.deny_safety(statement text, expected text) returns void language plpgsql as $$
declare code text;
begin
  begin execute statement; exception when others then get stacked diagnostics code=returned_sqlstate; end;
  if code is distinct from expected then raise exception 'Expected %, got %: %',expected,coalesce(code,'success'),statement; end if;
end;$$;
insert into auth.users(id,email) values
('00000000-0000-4000-8000-000000000001','safety-a@example.test'),
('00000000-0000-4000-8000-000000000002','safety-b@example.test'),
('00000000-0000-4000-8000-000000000003','safety-mod@example.test');
insert into private.moderators values('00000000-0000-4000-8000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
select set_config('test.conn',(public.request_connection('00000000-0000-4000-8000-000000000002')).id::text,true);
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
select set_config('test.thread',public.accept_connection(current_setting('test.conn')::uuid)::text,true);
with inserted as (insert into public.messages(conversation_id,sender_id,content) values(current_setting('test.thread')::uuid,auth.uid(),'text for moderator') returning id)
select set_config('test.msg',id::text,true) from inserted;
with inserted as (insert into public.posts(author_id,content) values(auth.uid(),'An example update') returning id)
select set_config('test.post',id::text,true) from inserted;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
select private.deny_safety($q$select public.report_abuse('message',current_setting('test.msg')::uuid,'Private message')$q$,'42501');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
select public.report_abuse('message',current_setting('test.msg')::uuid,'Please review this message');
select public.report_abuse('message',current_setting('test.msg')::uuid,'Repeat report');
select public.report_abuse('post',current_setting('test.post')::uuid,'Please review this post');
select private.check_safety(jsonb_array_length(public.safety_summary(true)->'reports')=0,'Reporter cannot read the moderator queue');
select private.deny_safety($q$select public.review_abuse(current_setting('test.msg')::uuid,'remove')$q$,'42501');
select private.deny_safety($q$insert into private.moderators values(auth.uid())$q$,'42501');
select public.set_builder_block('00000000-0000-4000-8000-000000000002',true);
select private.check_safety((select count(*)=0 from public.posts),'Blocker cannot see blocked posts');
select private.check_safety((select count(*)=0 from public.messages),'Blocker cannot read blocked conversation');
select private.check_safety((select count(*)=0 from public.connections),'Blocked connection hidden');
select private.check_safety(jsonb_array_length(public.safety_summary()->'blocked')=1,'Blocker can manage own blocked list');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
select private.check_safety((select count(*)=0 from public.profiles where id='00000000-0000-4000-8000-000000000001'),'Blocked builder cannot discover blocker');
select private.deny_safety($q$select public.request_connection('00000000-0000-4000-8000-000000000001')$q$,'42501');
select private.deny_safety($q$insert into public.messages(conversation_id,sender_id,content) values(current_setting('test.thread')::uuid,auth.uid(),'Unavailable')$q$,'42501');
select private.check_safety(jsonb_array_length(public.safety_summary()->'blocked')=0,'Other users cannot inspect block list');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000003';
select private.check_safety(jsonb_array_length(public.safety_summary()->'reports')=0,'Workspace snapshot omits reported excerpts');
select private.check_safety(jsonb_array_length(public.safety_summary(true)->'reports')=2,'Moderator sees two distinct items');
select public.review_abuse((select (r->>'id')::uuid from jsonb_array_elements(public.safety_summary(true)->'reports') r where r->>'kind'='message'),'remove');
select public.review_abuse((select (r->>'id')::uuid from jsonb_array_elements(public.safety_summary(true)->'reports') r where r->>'kind'='post'),'warn');
select private.check_safety(jsonb_array_length(public.safety_summary(true)->'reports')=0,'Reviewed items leave queue');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';
select private.check_safety(jsonb_array_length(public.safety_summary()->'warnings')=1,'Warned subject receives notice');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
select public.set_builder_block('00000000-0000-4000-8000-000000000002',false);
select private.check_safety((select count(*)=1 from public.conversations),'Unblock restores access');
select private.check_safety((select count(*)=0 from public.messages),'Removed item stays removed');
select private.deny_safety($q$select public.delete_my_account('yes')$q$,'22023');
select public.delete_my_account('DELETE');
reset role;
select private.check_safety((select count(*)=0 from auth.users where id='00000000-0000-4000-8000-000000000001'),'Only current identity deleted');
select private.check_safety((select count(*)=2 from auth.users),'Other identities preserved');
select private.check_safety((select count(*)=0 from public.conversations),'Deleted account cascades private threads');
rollback;
