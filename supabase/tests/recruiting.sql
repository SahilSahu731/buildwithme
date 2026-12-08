-- Disposable database only. The transaction includes all fixtures and helpers.
begin;
insert into auth.users(id,email) values
 ('00000000-0000-4000-8000-000000000011','role-owner@example.test'),
 ('00000000-0000-4000-8000-000000000012','role-applicant@example.test'),
 ('00000000-0000-4000-8000-000000000013','role-reader@example.test');
insert into public.projects(id,owner_id,name,tagline) values
 ('10000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011','Recruiting project','A recruitment workflow');
create function private.recruiting_assert(ok boolean) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'Recruiting assertion failed'; end if; end;$$;
grant execute on function private.recruiting_assert(boolean) to anon,authenticated;
grant usage on schema private to anon;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000011';
select public.add_project_role('10000000-0000-4000-8000-000000000010','Designer',array['Figma'],'4 hours a week');
reset role;
set local role anon;
set local request.jwt.claim.sub='';
select private.recruiting_assert((select count(*)=1 from public.project_roles where title='Designer'));
do $$ begin
  begin perform * from public.project_applications; raise exception 'Applications should be private'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000012';
select public.apply_to_project_role((select id from public.project_roles where title='Designer'),'I can build your prototype.','https://example.test/work');
select public.apply_to_project_role((select id from public.project_roles where title='Designer'),'Repeat application');
select private.recruiting_assert((select count(*)=1 from public.project_applications where work_sample='https://example.test/work'));
do $$ begin
  begin perform public.review_project_application((select id from public.project_applications),'accepted'); raise exception 'Only owner can accept'; exception when insufficient_privilege then null; end;
  begin insert into public.posts(author_id,project_id,content) values(auth.uid(),'10000000-0000-4000-8000-000000000010','Premature update'); raise exception 'Applicant cannot post team updates'; exception when insufficient_privilege then null; end;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000013';
select private.recruiting_assert((select count(*)=0 from public.project_applications));
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000011';
select public.review_project_application((select id from public.project_applications),'reply');
select public.review_project_application((select id from public.project_applications),'reply');
select private.recruiting_assert((select count(*)=1 from public.conversations));
select private.recruiting_assert((select count(*)=0 from public.connections));
insert into public.messages(conversation_id,sender_id,content) select conversation_id,auth.uid(),'Tell me about the prototype.' from public.project_applications;
select private.recruiting_assert(public.two_way_recruiting_threads('10000000-0000-4000-8000-000000000010')=0);
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000012';
insert into public.messages(conversation_id,sender_id,content) select conversation_id,auth.uid(),'Here is how we could start.' from public.project_applications;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000011';
select private.recruiting_assert(public.two_way_recruiting_threads('10000000-0000-4000-8000-000000000010')=1);
select public.review_project_application((select id from public.project_applications),'accepted');
select public.review_project_application((select id from public.project_applications),'accepted');
select private.recruiting_assert((select count(*)=1 from public.project_members where role_title='Designer'));
select public.close_project_role((select id from public.project_roles where title='Designer'));
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000012';
insert into public.posts(author_id,project_id,content) values(auth.uid(),'10000000-0000-4000-8000-000000000010','A first team update.');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000013';
do $$ begin
  begin perform public.apply_to_project_role((select id from public.project_roles where title='Designer'),'I want to apply late.'); raise exception 'Closed role accepted an application'; exception when invalid_parameter_value then null; end;
end $$;
rollback;
