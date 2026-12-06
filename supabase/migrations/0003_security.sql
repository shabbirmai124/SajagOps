create or replace function public.is_org_member(target_org uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.memberships m where m.organisation_id=target_org and m.user_id=(select auth.uid())) $$;
revoke all on function public.is_org_member(uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated;
revoke all on function public.has_org_role(uuid,text[]) from public, anon;
grant execute on function public.has_org_role(uuid,text[]) to authenticated;
revoke all on function public.create_organisation(text) from public, anon;
grant execute on function public.create_organisation(text) to authenticated;
revoke all on public.audit_logs from anon;
create policy "memberships cannot self elevate" on public.memberships for update to authenticated using (public.has_org_role(organisation_id,array['owner','admin'])) with check (public.has_org_role(organisation_id,array['owner']));
