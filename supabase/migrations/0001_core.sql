create extension if not exists pgcrypto;

create table public.organisations (
  id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 2 and 160), created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now()
);
create table public.memberships (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, role text not null default 'member' check (role in ('owner','admin','manager','member','viewer')), created_at timestamptz not null default now(), unique(organisation_id,user_id)
);
create table public.properties (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, name text not null, address text not null, property_type text not null default 'Commercial', jurisdiction text not null default 'England', notes text, archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.contractors (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, name text not null, email text, phone text, service_categories text[] not null default '{}', qualifications_reviewed boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.assets (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, property_id uuid not null references public.properties(id) on delete restrict, name text not null, category text not null, asset_identifier text, manufacturer text, model text, serial_number text, installed_on date, retired_at timestamptz, created_at timestamptz not null default now(), unique(organisation_id,asset_identifier)
);
create table public.obligations (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, property_id uuid not null references public.properties(id) on delete restrict, asset_id uuid references public.assets(id) on delete set null, contractor_id uuid references public.contractors(id) on delete set null, title text not null, interval_label text, due_date date not null, status text not null default 'expected' check (status in ('expected','received','processing','needs_review','accepted','cancelled')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.evidence (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, property_id uuid references public.properties(id) on delete set null, obligation_id uuid references public.obligations(id) on delete set null, contractor_id uuid references public.contractors(id) on delete set null, original_filename text not null, storage_path text not null, mime_type text not null, byte_size bigint not null check(byte_size > 0 and byte_size <= 20971520), sha256 text not null, status text not null default 'needs_review' check(status in ('needs_review','accepted','rejected')), received_at timestamptz not null default now(), reviewed_by uuid references auth.users(id), reviewed_at timestamptz
);
create table public.actions (
  id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade, property_id uuid not null references public.properties(id) on delete restrict, asset_id uuid references public.assets(id) on delete set null, evidence_id uuid references public.evidence(id) on delete set null, title text not null, description text, priority text not null default 'medium' check(priority in ('low','medium','high','urgent')), status text not null default 'open' check(status in ('open','assigned','work_scheduled','awaiting_verification','closed')), owner_id uuid references auth.users(id), due_date date, closed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key, organisation_id uuid not null references public.organisations(id) on delete cascade, actor_id uuid references auth.users(id) on delete set null, action text not null, entity_type text not null, entity_id uuid, details jsonb not null default '{}', created_at timestamptz not null default now()
);

create index properties_org_idx on public.properties(organisation_id);
create index assets_property_idx on public.assets(organisation_id,property_id);
create index obligations_due_idx on public.obligations(organisation_id,due_date,status);
create index evidence_status_idx on public.evidence(organisation_id,status,received_at desc);
create index actions_status_idx on public.actions(organisation_id,status,due_date);
create index audit_org_time_idx on public.audit_logs(organisation_id,created_at desc);

create or replace function public.is_org_member(target_org uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.memberships m where m.organisation_id = target_org and m.user_id = (select auth.uid()))
$$;
create or replace function public.has_org_role(target_org uuid, allowed text[]) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.memberships m where m.organisation_id = target_org and m.user_id = (select auth.uid()) and m.role = any(allowed))
$$;

alter table public.organisations enable row level security;
alter table public.memberships enable row level security;
alter table public.properties enable row level security;
alter table public.contractors enable row level security;
alter table public.assets enable row level security;
alter table public.obligations enable row level security;
alter table public.evidence enable row level security;
alter table public.actions enable row level security;
alter table public.audit_logs enable row level security;

create policy "members read organisations" on public.organisations for select to authenticated using (public.is_org_member(id));
create policy "authenticated create organisation" on public.organisations for insert to authenticated with check (created_by = (select auth.uid()));
create policy "members read memberships" on public.memberships for select to authenticated using (public.is_org_member(organisation_id));
create policy "owners manage memberships" on public.memberships for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin'])) with check (public.has_org_role(organisation_id,array['owner','admin']));
create policy "creator adds self as owner" on public.memberships for insert to authenticated with check (user_id=(select auth.uid()) and role='owner' and exists(select 1 from public.organisations o where o.id=organisation_id and o.created_by=(select auth.uid())));
create policy "org members read properties" on public.properties for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage properties" on public.properties for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager']));
create policy "org members read contractors" on public.contractors for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage contractors" on public.contractors for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager']));
create policy "org members read assets" on public.assets for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage assets" on public.assets for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager']));
create policy "org members read obligations" on public.obligations for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage obligations" on public.obligations for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager']));
create policy "org members read evidence" on public.evidence for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors insert evidence" on public.evidence for insert to authenticated with check (public.has_org_role(organisation_id,array['owner','admin','manager','member']));
create policy "reviewers update evidence" on public.evidence for update to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager']));
create policy "org members read actions" on public.actions for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage actions" on public.actions for all to authenticated using (public.has_org_role(organisation_id,array['owner','admin','manager','member'])) with check (public.has_org_role(organisation_id,array['owner','admin','manager','member']));
create policy "org members read audit" on public.audit_logs for select to authenticated using (public.is_org_member(organisation_id));
create policy "members append audit" on public.audit_logs for insert to authenticated with check (public.is_org_member(organisation_id) and actor_id=(select auth.uid()));

create or replace function public.create_organisation(org_name text) returns uuid language plpgsql security invoker set search_path = '' as $$
declare new_org uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 insert into public.organisations(name,created_by) values (trim(org_name),auth.uid()) returning id into new_org;
 insert into public.memberships(organisation_id,user_id,role) values (new_org,auth.uid(),'owner');
 return new_org;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('evidence','evidence',false,20971520,array['application/pdf','image/jpeg','image/png','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv']) on conflict(id) do nothing;
create policy "members read private evidence files" on storage.objects for select to authenticated using (bucket_id='evidence' and public.is_org_member((storage.foldername(name))[1]::uuid));
create policy "org editors upload private evidence files" on storage.objects for insert to authenticated with check (bucket_id='evidence' and public.has_org_role((storage.foldername(name))[1]::uuid,array['owner','admin','manager','member']));
create policy "org admins delete evidence files" on storage.objects for delete to authenticated using (bucket_id='evidence' and public.has_org_role((storage.foldername(name))[1]::uuid,array['owner','admin']));
