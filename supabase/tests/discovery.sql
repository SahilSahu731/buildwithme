-- Disposable database; fixtures and assertions are rolled back.
begin;
create function private.discovery_assert(result boolean, explanation text) returns void language plpgsql as $$
begin if result is distinct from true then raise exception '%', explanation; end if; end $$;
grant execute on function private.discovery_assert(boolean,text) to authenticated;
insert into auth.users(id,email) values ('f0000000-0000-4000-8000-000000000001','discovery-a@example.test'),('f0000000-0000-4000-8000-000000000002','discovery-b@example.test'),('f0000000-0000-4000-8000-000000000003','discovery-c@example.test');
insert into public.projects(id,owner_id,name,tagline) values ('f0000000-0000-4000-8000-000000000004','f0000000-0000-4000-8000-000000000003','Followed','An independent project');
insert into public.project_members(project_id,user_id,role_title) values ('f0000000-0000-4000-8000-000000000004','f0000000-0000-4000-8000-000000000001','Designer');
insert into public.posts(id,author_id,content,project_id,created_at) values
 ('f0000000-0000-4000-8000-000000000011','f0000000-0000-4000-8000-000000000002','Maker update',null,'2026-10-01'),
 ('f0000000-0000-4000-8000-000000000012','f0000000-0000-4000-8000-000000000003','Project update','f0000000-0000-4000-8000-000000000004','2026-10-02'),
 ('f0000000-0000-4000-8000-000000000013','f0000000-0000-4000-8000-000000000003','Unrelated update',null,'2026-10-03');
set local role authenticated;
set local request.jwt.claim.sub='f0000000-0000-4000-8000-000000000001';
insert into public.matching_preferences(user_id,offers,wants,hours,available) values(auth.uid(),array['React'],array['Design'],8,false);
insert into public.builder_selections values(auth.uid(),'f0000000-0000-4000-8000-000000000002','pass');
update public.builder_selections set selection='shortlist';
insert into public.builder_follows values(auth.uid(),'f0000000-0000-4000-8000-000000000002');
insert into public.project_follows values(auth.uid(),'f0000000-0000-4000-8000-000000000004');
select private.discovery_assert((select count(*)=2 from public.followed_posts_page()),'only followed builder and project updates');
select private.discovery_assert((select count(*)=1 from public.followed_posts_page('recent',0,'2026-10-02','f0000000-0000-4000-8000-000000000012')),'following pagination resumes after cursor');
set local request.jwt.claim.sub='f0000000-0000-4000-8000-000000000002';
select private.discovery_assert((select count(*)=0 from public.matching_preferences),'paused matching preferences are private');
select private.discovery_assert((select count(*)=0 from public.builder_selections),'private shortlist');
select private.discovery_assert((select count(*)=0 from public.builder_follows),'private builder follows');
select private.discovery_assert((select count(*)=0 from public.followed_posts_page()),'following feed is per account');
set local request.jwt.claim.sub='f0000000-0000-4000-8000-000000000001';
update public.matching_preferences set available=true;
set local request.jwt.claim.sub='f0000000-0000-4000-8000-000000000002';
select private.discovery_assert((select count(*)=1 from public.matching_preferences),'opted-in profile visible to signed-in builders');
with changed as (update public.matching_preferences set hours=80 returning user_id) select private.discovery_assert((select count(*)=0 from changed),'cofounder cannot edit another profile');
select private.discovery_assert((select count(*)=1 from public.discovery_builders_page(true,'',array[]::text[],false,0)),'matches only include available builders');
select private.discovery_assert((select count(*)=1 from public.discovery_builders_page(false,'',array[]::text[],true,0)),'only opted-in builders are marked available');
select private.discovery_assert((select count(*)=0 from public.discovery_builders_page(true,'does-not-exist',array[]::text[],false,0)),'server filters matching directory');
select private.discovery_assert((select count(*)=0 from public.discovery_builders_page(true,'',array[]::text[],false,20)),'directory page end');
select private.discovery_assert((select count(*)=1 from public.builder_projects_page('f0000000-0000-4000-8000-000000000001',0)),'portfolio includes project membership');
select private.discovery_assert((select count(*)=1 from public.builder_projects_page('f0000000-0000-4000-8000-000000000003',0)),'portfolio includes project ownership');
select private.discovery_assert((select count(*)=0 from public.builder_projects_page('f0000000-0000-4000-8000-000000000002',0)),'unrelated portfolio stays empty');
rollback;
