alter table public.hub_tasks
add column if not exists release_id uuid references public.releases(id) on delete set null;

create index if not exists hub_tasks_release_idx on public.hub_tasks(release_id);

grant update on public.profiles to authenticated;

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update to authenticated
using (private.is_admin())
with check (private.is_admin());

drop policy if exists "artists_read_assigned" on public.artists;
create policy "artists_read_assigned_or_workflow_role" on public.artists for select to authenticated
using (
  private.can_access_artist(id)
  or private.current_role() in (
    'rights_admin'::public.app_role,
    'distribution'::public.app_role,
    'release_ops'::public.app_role
  )
);

drop policy if exists "releases_read_assigned" on public.releases;
create policy "releases_read_assigned_or_workflow_role" on public.releases for select to authenticated
using (
  private.can_access_artist(artist_id)
  or private.current_role() in (
    'rights_admin'::public.app_role,
    'distribution'::public.app_role,
    'release_ops'::public.app_role
  )
);

drop policy if exists "releases_workflow_update" on public.releases;
create policy "releases_workflow_update" on public.releases for update to authenticated
using (
  (private.current_role() = 'manager'::public.app_role and private.can_access_artist(artist_id))
  or private.current_role() in (
    'owner'::public.app_role,
    'admin'::public.app_role,
    'rights_admin'::public.app_role,
    'distribution'::public.app_role,
    'release_ops'::public.app_role
  )
)
with check (
  (private.current_role() = 'manager'::public.app_role and private.can_access_artist(artist_id))
  or private.current_role() in (
    'owner'::public.app_role,
    'admin'::public.app_role,
    'rights_admin'::public.app_role,
    'distribution'::public.app_role,
    'release_ops'::public.app_role
  )
);

drop policy if exists "hub_tasks_manager_create_mrla_release_handoff" on public.hub_tasks;
create policy "hub_tasks_manager_create_mrla_release_handoff" on public.hub_tasks for insert to authenticated
with check (
  hub_key = 'mrla'
  and created_by = (select auth.uid())
  and private.current_role() = 'manager'::public.app_role
  and artist_id is not null
  and release_id is not null
  and private.can_access_artist(artist_id)
  and exists (
    select 1
    from public.releases r
    where r.id = release_id
      and r.artist_id = hub_tasks.artist_id
  )
);
