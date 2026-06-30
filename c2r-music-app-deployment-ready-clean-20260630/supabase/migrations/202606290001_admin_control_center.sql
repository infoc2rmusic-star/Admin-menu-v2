create table if not exists public.role_permissions (
  role public.app_role primary key,
  label text not null,
  description text not null default '',
  allowed_hubs text[] not null default '{}'::text[],
  can_manage_users boolean not null default false,
  can_manage_roles boolean not null default false,
  can_manage_artist_access boolean not null default false,
  can_edit_hub_builder boolean not null default false,
  can_use_ai_assistant boolean not null default true,
  can_view_audit_logs boolean not null default false,
  can_view_private_artist_data boolean not null default false,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hub_configurations (
  hub_key text primary key,
  label text not null,
  description text not null default '',
  table_columns text[] not null default '{}'::text[],
  form_fields jsonb not null default '[]'::jsonb,
  filters jsonb not null default '[]'::jsonb,
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id),
  action text not null,
  resource_type text not null,
  resource_id text,
  hub_key text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_actor_created_idx on public.audit_logs(actor_id, created_at desc);
create index if not exists audit_logs_hub_created_idx on public.audit_logs(hub_key, created_at desc);

create table if not exists public.ai_assistant_logs (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id),
  prompt text not null,
  response_summary text not null,
  mode text not null check (mode in ('content', 'debug', 'workflow', 'forms', 'metadata', 'copy')),
  requires_confirmation boolean not null default false,
  status text not null default 'suggested' check (status in ('draft', 'suggested', 'confirmed', 'applied', 'rejected')),
  confirmed_by uuid references public.profiles(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists ai_assistant_logs_requester_created_idx on public.ai_assistant_logs(requester_id, created_at desc);

create or replace function private.can_manage_users()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_manage_users = true
    ),
    false
  )
$$;

create or replace function private.can_manage_roles()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_manage_roles = true
    ),
    false
  )
$$;

create or replace function private.can_manage_artist_access()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_manage_artist_access = true
    ),
    false
  )
$$;

create or replace function private.can_edit_hub_builder()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_edit_hub_builder = true
    ),
    false
  )
$$;

create or replace function private.can_use_ai_assistant()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_use_ai_assistant = true
    ),
    false
  )
$$;

create or replace function private.can_view_audit_logs()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_view_audit_logs = true
    ),
    false
  )
$$;

create or replace function private.can_view_private_artist_data()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and can_view_private_artist_data = true
    ),
    false
  )
$$;

create or replace function private.can_access_hub(target_hub text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.is_admin()
    or exists (
      select 1
      from public.role_permissions
      where role = private.current_role()
        and target_hub = any(allowed_hubs)
    ),
    false
  )
$$;

grant execute on function private.can_manage_users() to authenticated;
grant execute on function private.can_manage_roles() to authenticated;
grant execute on function private.can_manage_artist_access() to authenticated;
grant execute on function private.can_edit_hub_builder() to authenticated;
grant execute on function private.can_use_ai_assistant() to authenticated;
grant execute on function private.can_view_audit_logs() to authenticated;
grant execute on function private.can_view_private_artist_data() to authenticated;
grant execute on function private.can_access_hub(text) to authenticated;

alter table public.role_permissions enable row level security;
alter table public.hub_configurations enable row level security;
alter table public.audit_logs enable row level security;
alter table public.ai_assistant_logs enable row level security;

drop policy if exists "role_permissions_admin_select" on public.role_permissions;
create policy "role_permissions_admin_select" on public.role_permissions for select to authenticated
using (private.is_admin());

drop policy if exists "role_permissions_admin_write" on public.role_permissions;
create policy "role_permissions_admin_write" on public.role_permissions for insert to authenticated
with check (private.is_admin());
create policy "role_permissions_admin_update" on public.role_permissions for update to authenticated
using (private.is_admin()) with check (private.is_admin());
create policy "role_permissions_admin_delete" on public.role_permissions for delete to authenticated
using (private.is_admin());

drop policy if exists "hub_configurations_admin_select" on public.hub_configurations;
create policy "hub_configurations_admin_select" on public.hub_configurations for select to authenticated
using (private.is_admin());

drop policy if exists "hub_configurations_admin_write" on public.hub_configurations;
create policy "hub_configurations_admin_write" on public.hub_configurations for insert to authenticated
with check (private.is_admin());
create policy "hub_configurations_admin_update" on public.hub_configurations for update to authenticated
using (private.is_admin()) with check (private.is_admin());
create policy "hub_configurations_admin_delete" on public.hub_configurations for delete to authenticated
using (private.is_admin());

drop policy if exists "audit_logs_select" on public.audit_logs;
create policy "audit_logs_select" on public.audit_logs for select to authenticated
using (private.can_view_audit_logs());

drop policy if exists "audit_logs_insert" on public.audit_logs;
create policy "audit_logs_insert" on public.audit_logs for insert to authenticated
with check (actor_id = (select auth.uid()));

drop policy if exists "ai_assistant_logs_select" on public.ai_assistant_logs;
create policy "ai_assistant_logs_select" on public.ai_assistant_logs for select to authenticated
using (requester_id = (select auth.uid()) or private.can_view_audit_logs());

drop policy if exists "ai_assistant_logs_insert" on public.ai_assistant_logs;
create policy "ai_assistant_logs_insert" on public.ai_assistant_logs for insert to authenticated
with check (requester_id = (select auth.uid()) and private.can_use_ai_assistant());

grant select, insert, update, delete on public.role_permissions to authenticated;
grant select, insert, update, delete on public.hub_configurations to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant select, insert on public.ai_assistant_logs to authenticated;

create trigger role_permissions_updated_at before update on public.role_permissions for each row execute function public.set_updated_at();
create trigger hub_configurations_updated_at before update on public.hub_configurations for each row execute function public.set_updated_at();

insert into public.role_permissions (
  role,
  label,
  description,
  allowed_hubs,
  can_manage_users,
  can_manage_roles,
  can_manage_artist_access,
  can_edit_hub_builder,
  can_use_ai_assistant,
  can_view_audit_logs,
  can_view_private_artist_data
)
values
  ('owner', 'Owner', 'Full system ownership across every hub, user, and security surface.', array['admin', 'artist', 'management', 'ar', 'release-ops', 'distribution', 'mrla', 'rights', 'contracts', 'finance', 'merch', 'media', 'tasks', 'marketing', 'creative', 'production', 'catalog', 'culture', 'network', 'sports', 'gaming', 'comedy', 'sub-labels', 'hr'], true, true, true, true, true, true, true),
  ('admin', 'Admin', 'Full administrative control over access, hub configuration, and audit review.', array['admin', 'artist', 'management', 'ar', 'release-ops', 'distribution', 'mrla', 'rights', 'contracts', 'finance', 'merch', 'media', 'tasks', 'marketing', 'creative', 'production', 'catalog', 'culture', 'network', 'sports', 'gaming', 'comedy', 'sub-labels', 'hr'], true, true, true, true, true, true, true),
  ('hr', 'Human Resources', 'Onboarding, approvals, access support, and team readiness.', array['admin', 'artist', 'management', 'tasks', 'hr'], true, false, true, false, true, true, true),
  ('artist', 'Artist', 'Artist-facing portal access for releases, contracts, tasks, and communication.', array['artist', 'release-ops', 'distribution', 'rights', 'media', 'merch', 'tasks'], false, false, false, false, true, false, true),
  ('manager', 'Artist Manager', 'Artist development, scheduling, release prep, and handoffs.', array['artist', 'management', 'release-ops', 'distribution', 'mrla', 'rights', 'finance', 'media', 'merch', 'tasks', 'catalog'], false, false, true, false, true, false, true),
  ('sub_label_manager', 'Sub Label Manager', 'Imprint oversight with release, finance, and artist coordination.', array['management', 'release-ops', 'distribution', 'mrla', 'rights', 'finance', 'tasks', 'catalog'], false, false, true, false, true, false, true),
  ('rights_admin', 'Music Rights & Licensing', 'Clearance, licensing, registrations, and rights blockers.', array['mrla', 'rights', 'release-ops', 'finance', 'tasks', 'catalog'], false, false, true, false, true, true, true),
  ('distribution', 'Distribution', 'DSP delivery, metadata QA, returns, and launch monitoring.', array['distribution', 'release-ops', 'tasks', 'catalog'], false, false, false, false, true, false, false),
  ('ar', 'A&R', 'Talent scouting, evaluation, and roster recommendations.', array['ar', 'artist', 'management', 'tasks', 'catalog'], false, false, true, false, true, false, true),
  ('release_ops', 'Release Operations', 'Release execution, metadata review, and cross-hub handoff.', array['release-ops', 'mrla', 'rights', 'distribution', 'tasks', 'catalog'], false, false, true, false, true, false, true),
  ('marketing', 'Marketing', 'Campaign planning, content, and growth workflows.', array['media', 'merch', 'artist', 'release-ops', 'tasks', 'catalog'], false, false, false, false, true, false, true),
  ('creative', 'Creative', 'Creative production, briefs, revisions, and approvals.', array['media', 'merch', 'artist', 'release-ops', 'tasks'], false, false, false, false, true, false, true),
  ('production', 'Production', 'Scheduling, shoots, post-production, and delivery tracking.', array['media', 'merch', 'artist', 'release-ops', 'tasks'], false, false, false, false, true, false, true),
  ('finance', 'Finance', 'Royalties, budgets, reconciliations, and reporting.', array['finance', 'rights', 'release-ops', 'tasks', 'catalog'], false, false, false, false, true, true, true),
  ('catalog', 'Catalog Administration', 'Catalog, documents, metadata, and asset control.', array['catalog', 'rights', 'release-ops', 'tasks', 'artist'], false, false, false, false, true, false, true),
  ('culture', 'C2R Culture', 'Culture programming and media operations.', array['culture', 'media', 'tasks'], false, false, false, false, true, false, true),
  ('network', 'C2R Network', 'Network-wide programming for sports, gaming, and comedy.', array['network', 'sports', 'gaming', 'comedy', 'media', 'tasks'], false, false, false, false, true, false, true),
  ('sports', 'C2R Sports Network', 'Sports programming, schedules, and broadcast support.', array['sports', 'media', 'tasks'], false, false, false, false, true, false, false),
  ('gaming', 'C2R Gaming Network', 'Gaming streams, community activity, and clips.', array['gaming', 'media', 'tasks'], false, false, false, false, true, false, false),
  ('comedy', 'C2R Comedy Network', 'Comedy bookings, events, and content operations.', array['comedy', 'media', 'tasks'], false, false, false, false, true, false, false)
on conflict (role) do update set
  label = excluded.label,
  description = excluded.description,
  allowed_hubs = excluded.allowed_hubs,
  can_manage_users = excluded.can_manage_users,
  can_manage_roles = excluded.can_manage_roles,
  can_manage_artist_access = excluded.can_manage_artist_access,
  can_edit_hub_builder = excluded.can_edit_hub_builder,
  can_use_ai_assistant = excluded.can_use_ai_assistant,
  can_view_audit_logs = excluded.can_view_audit_logs,
  can_view_private_artist_data = excluded.can_view_private_artist_data;

insert into public.hub_configurations (
  hub_key,
  label,
  description,
  table_columns,
  form_fields,
  filters
)
values
  ('admin', 'Admin Hub', 'User approvals, role governance, hub builder tools, audit review, and system safety.', array['member', 'role', 'artist access', 'status'], '[{"key":"label","label":"Label","helper":"Visible label for the hub","type":"text"},{"key":"description","label":"Description","helper":"Short hub summary","type":"textarea"}]'::jsonb, '[{"key":"status","label":"Status","options":["active","pending","suspended"]}]'::jsonb),
  ('artist', 'Artist Hub', 'Artist-facing dashboard for releases, schedule, contracts, tasks, and team communication.', array['artist', 'release', 'status', 'notes'], '[{"key":"focus","label":"Focus note","helper":"Short priority message for the artist","type":"textarea"},{"key":"next_release","label":"Next release","helper":"Visible on the portal home screen","type":"text"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Draft","Ready","Live"]}]'::jsonb),
  ('management', 'Management Hub', 'Weekly planning, artist schedules, release routing, and handoffs.', array['artist', 'task', 'status', 'due_date'], '[{"key":"priority","label":"Priority","helper":"Flag the week''s most urgent work","type":"select"},{"key":"artist_scope","label":"Artist scope","helper":"Which artist or roster does this touch?","type":"text"}]'::jsonb, '[{"key":"priority","label":"Priority","options":["All","Critical","High","Normal"]}]'::jsonb),
  ('release-ops', 'Release Hub', 'Metadata readiness, assets, delivery timelines, and launch-quality checks.', array['title', 'artist', 'rights', 'distribution'], '[{"key":"release_notes","label":"Release notes","helper":"Use for blockers or missing assets","type":"textarea"},{"key":"deadline","label":"Deadline","helper":"Critical launch date","type":"date"}]'::jsonb, '[{"key":"readiness","label":"Readiness","options":["All","Needs review","Ready","Live"]}]'::jsonb),
  ('distribution', 'Distribution Hub', 'Delivery, returns, metadata review, and launch readiness across DSPs.', array['title', 'artist', 'delivery', 'status'], '[{"key":"delivery_notes","label":"Delivery notes","helper":"DSP blockers or launch detail","type":"textarea"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Ready","Delivered","Live","Returned"]}]'::jsonb),
  ('mrla', 'Rights & Licensing Hub', 'Clearance, splits, publishing, registrations, licensing, and rights blockers.', array['release', 'artist', 'rights', 'blockers'], '[{"key":"clearance_notes","label":"Clearance notes","helper":"Publishing, PRO, or split concerns","type":"textarea"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Needs review","In review","Cleared","Registered"]}]'::jsonb),
  ('rights', 'Contract Hub', 'Contracts, signatures, counterparties, renewal dates, and private file access.', array['contract', 'counterparty', 'status', 'expiration'], '[{"key":"contract_type","label":"Contract type","helper":"Agreement type or legal bucket","type":"select"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Draft","Review","Sent","Signed"]}]'::jsonb),
  ('finance', 'Finance Hub', 'Royalties, payouts, revenue, budgets, and business reporting for the label.', array['release', 'artist', 'amount', 'status'], '[{"key":"budget_note","label":"Budget note","helper":"Use for recaps and approvals","type":"textarea"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Open","Reviewed","Paid"]}]'::jsonb),
  ('tasks', 'Task Hub', 'Unified task routing, due dates, blockers, and completion tracking across the workspace.', array['task', 'owner', 'priority', 'status'], '[{"key":"title","label":"Title","helper":"Short actionable outcome","type":"text"}]'::jsonb, '[{"key":"status","label":"Status","options":["All","Todo","In progress","Waiting","Done"]}]'::jsonb)
on conflict (hub_key) do update set
  label = excluded.label,
  description = excluded.description,
  table_columns = excluded.table_columns,
  form_fields = excluded.form_fields,
  filters = excluded.filters;
