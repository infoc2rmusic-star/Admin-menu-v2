create or replace function private.is_approved_user()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select approved from public.profiles where id = (select auth.uid())),
    false
  )
$$;

grant execute on function private.is_approved_user() to authenticated;

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) > 0),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists direct_messages_sender_created_idx
on public.direct_messages(sender_id, created_at desc);

create index if not exists direct_messages_recipient_created_idx
on public.direct_messages(recipient_id, created_at desc);

alter table public.direct_messages enable row level security;

drop policy if exists "profiles_read_approved_directory" on public.profiles;
create policy "profiles_read_approved_directory" on public.profiles for select to authenticated
using (approved = true and private.is_approved_user());

drop policy if exists "direct_messages_read_participants" on public.direct_messages;
create policy "direct_messages_read_participants" on public.direct_messages for select to authenticated
using (
  sender_id = (select auth.uid())
  or recipient_id = (select auth.uid())
);

drop policy if exists "direct_messages_send_approved_users" on public.direct_messages;
create policy "direct_messages_send_approved_users" on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and private.is_approved_user()
  and exists (
    select 1
    from public.profiles recipient
    where recipient.id = direct_messages.recipient_id
      and recipient.approved = true
  )
);

drop policy if exists "direct_messages_mark_read" on public.direct_messages;
create policy "direct_messages_mark_read" on public.direct_messages for update to authenticated
using (recipient_id = (select auth.uid()))
with check (recipient_id = (select auth.uid()));

grant select, insert on public.direct_messages to authenticated;
grant update (read_at) on public.direct_messages to authenticated;
