-- SajagOps Extended MVP Schema: Site -> Building -> Floor hierarchy, QR assets,
-- checklist templates, inspections, inspection responses, invitations, and notifications.

create table if not exists public.buildings (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.floors (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  building_id uuid not null references public.buildings(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.assets
  add column if not exists building_id uuid references public.buildings(id) on delete set null,
  add column if not exists floor_id uuid references public.floors(id) on delete set null,
  add column if not exists location_detail text,
  add column if not exists qr_code_value text,
  add column if not exists status text not null default 'Active' check (status in ('Active', 'Under Maintenance', 'Attention required', 'Retired'));

create table if not exists public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  name text not null,
  category text not null,
  review_status text not null default 'Needs Professional Review' check (review_status in ('Approved (Internal)', 'Needs Professional Review')),
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  template_id uuid not null references public.checklist_templates(id) on delete cascade,
  prompt text not null,
  is_critical boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict,
  asset_id uuid not null references public.assets(id) on delete restrict,
  template_id uuid references public.checklist_templates(id) on delete set null,
  inspector_id uuid references auth.users(id) on delete set null,
  scheduled_date date not null,
  completed_at timestamptz,
  status text not null default 'Scheduled' check (status in ('Scheduled', 'Draft (Offline)', 'Completed', 'Issue Found')),
  overall_result text not null default 'Pending' check (overall_result in ('Pending', 'Pass', 'Fail', 'Partial')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inspection_responses (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  inspection_id uuid not null references public.inspections(id) on delete cascade,
  checklist_item_id uuid references public.checklist_items(id) on delete set null,
  prompt text not null,
  result text not null check (result in ('Pass', 'Fail', 'N/A')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  recipient_user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  channel text not null default 'In-app' check (channel in ('In-app', 'Email digest')),
  severity text not null default 'Info' check (severity in ('Urgent', 'Reminder', 'Info')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.buildings enable row level security;
alter table public.floors enable row level security;
alter table public.checklist_templates enable row level security;
alter table public.checklist_items enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_responses enable row level security;
alter table public.notifications enable row level security;

create policy "org members read buildings" on public.buildings for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage buildings" on public.buildings for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager']));
create policy "org members read floors" on public.floors for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage floors" on public.floors for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager']));
create policy "org members read templates" on public.checklist_templates for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage templates" on public.checklist_templates for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager']));
create policy "org members read checklist items" on public.checklist_items for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage checklist items" on public.checklist_items for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager']));
create policy "org members read inspections" on public.inspections for select to authenticated using (public.is_org_member(organisation_id));
create policy "org contributors manage inspections" on public.inspections for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager','member'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager','member']));
create policy "org members read inspection responses" on public.inspection_responses for select to authenticated using (public.is_org_member(organisation_id));
create policy "org contributors manage inspection responses" on public.inspection_responses for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager','member'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager','member']));
create policy "org members read notifications" on public.notifications for select to authenticated using (public.is_org_member(organisation_id));
create policy "org editors manage notifications" on public.notifications for all to authenticated using (public.has_org_role(organisation_id, array['owner','admin','manager'])) with check (public.has_org_role(organisation_id, array['owner','admin','manager']));
