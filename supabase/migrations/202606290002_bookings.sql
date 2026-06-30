create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  requested_by uuid not null constraint bookings_requested_by_fkey references public.profiles(id),
  assigned_to uuid constraint bookings_assigned_to_fkey references public.profiles(id) on delete set null,
  calendar_event_id uuid references public.artist_calendar_events(id) on delete set null,
  booking_type text not null check (booking_type in ('studio_session', 'video_shoot', 'photoshoot')),
  title text not null,
  status text not null default 'requested' check (status in ('requested', 'reviewing', 'confirmed', 'scheduled', 'completed', 'cancelled')),
  preferred_date date,
  starts_at timestamptz,
  ends_at timestamptz,
  location text,
  budget numeric(12, 2) check (budget is null or budget >= 0),
  deliverables text,
  creative_brief text,
  equipment text,
  crew_notes text,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create index if not exists bookings_artist_date_idx on public.bookings(artist_id, preferred_date, starts_at);
create index if not exists bookings_status_type_idx on public.bookings(status, booking_type);
create index if not exists bookings_assigned_idx on public.bookings(assigned_to, status);

drop trigger if exists bookings_updated_at on public.bookings;
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

create or replace function private.can_manage_bookings()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    private.current_role() in (
      'owner'::public.app_role,
      'admin'::public.app_role,
      'manager'::public.app_role,
      'marketing'::public.app_role,
      'creative'::public.app_role,
      'production'::public.app_role
    ),
    false
  )
$$;

grant execute on function private.can_manage_bookings() to authenticated;

drop policy if exists "artists_read_assigned_or_workflow_role" on public.artists;
create policy "artists_read_assigned_or_workflow_role" on public.artists for select to authenticated
using (
  private.can_access_artist(id)
  or private.current_role() in (
    'rights_admin'::public.app_role,
    'distribution'::public.app_role,
    'release_ops'::public.app_role,
    'manager'::public.app_role,
    'marketing'::public.app_role,
    'creative'::public.app_role,
    'production'::public.app_role
  )
);

alter table public.bookings enable row level security;

drop policy if exists "bookings_select_scoped" on public.bookings;
create policy "bookings_select_scoped" on public.bookings for select to authenticated
using (
  private.can_access_artist(artist_id)
  or private.can_manage_bookings()
  or assigned_to = (select auth.uid())
);

drop policy if exists "bookings_insert_scoped" on public.bookings;
create policy "bookings_insert_scoped" on public.bookings for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and (
    private.can_access_artist(artist_id)
    or private.can_manage_bookings()
  )
);

drop policy if exists "bookings_update_staff" on public.bookings;
create policy "bookings_update_staff" on public.bookings for update to authenticated
using (
  private.can_manage_bookings()
  or assigned_to = (select auth.uid())
)
with check (
  private.can_manage_bookings()
  or assigned_to = (select auth.uid())
);

drop policy if exists "bookings_delete_admin" on public.bookings;
create policy "bookings_delete_admin" on public.bookings for delete to authenticated
using (private.is_admin());

grant select, insert, update, delete on public.bookings to authenticated;

update public.role_permissions
set allowed_hubs = allowed_hubs || array['bookings'],
    updated_at = now()
where role in ('owner', 'admin', 'artist', 'manager', 'marketing', 'creative', 'production')
  and not ('bookings' = any(allowed_hubs));

insert into public.hub_configurations (
  hub_key,
  label,
  description,
  table_columns,
  form_fields,
  filters
)
values (
  'bookings',
  'Booking Hub',
  'Studio sessions, video shoots, photoshoots, crew assignments, budget holds, and schedule approvals.',
  array['booking', 'artist', 'type', 'date', 'status', 'assignee'],
  '[
    {"key":"booking_type","label":"Booking type","helper":"Studio session, video shoot, or photoshoot","type":"select"},
    {"key":"preferred_date","label":"Preferred date","helper":"Requested booking date","type":"date"},
    {"key":"creative_brief","label":"Creative brief","helper":"Concept, goals, references, and context","type":"textarea"},
    {"key":"deliverables","label":"Deliverables","helper":"What the team must deliver after the booking","type":"textarea"}
  ]'::jsonb,
  '[{"key":"status","label":"Status","options":["All","Requested","Reviewing","Confirmed","Scheduled","Completed","Cancelled"]},{"key":"type","label":"Type","options":["All","Studio session","Video shoot","Photoshoot"]}]'::jsonb
)
on conflict (hub_key) do update set
  label = excluded.label,
  description = excluded.description,
  table_columns = excluded.table_columns,
  form_fields = excluded.form_fields,
  filters = excluded.filters,
  updated_at = now();
