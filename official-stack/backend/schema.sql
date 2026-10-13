-- PROPOSAL PROTOTYPE, NOT YET APPLIED TO A SUPABASE PROJECT.
-- Review with database/security owners; test RLS and race conditions before use.
-- Authentication identities are provided by auth.users (Supabase Auth).
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id),
  title text not null,
  description text not null default '',
  category text not null,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  location_name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  capacity integer check(capacity is null or capacity > 0),
  status text not null default 'ACTIVE' check(status in ('ACTIVE','COMPLETED','CANCELLED')),
  created_at timestamptz not null default now(),
  check(end_at > start_at)
);

create table if not exists public.categories (
  name text primary key
);

-- Instructor-requested portable venue check-in stations.
-- device_secret_hash stores SHA-256 of a high-entropy per-device secret.
create table if not exists public.check_in_devices (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  label text not null,
  device_secret_hash text not null unique,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- For the course prototype use test NFC tags or generated QR tokens.
-- Do not assume real university student-card compatibility/authorization.
create table if not exists public.check_in_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  credential_type text not null check(credential_type in ('NFC','QR')),
  credential_hash text not null,
  created_at timestamptz not null default now(),
  unique(credential_type, credential_hash)
);

create table if not exists public.participations (
  user_id uuid not null references auth.users(id),
  activity_id uuid not null references public.activities(id) on delete cascade,
  joined_at timestamptz not null default now(),
  attendance_status text not null default 'JOINED'
    check(attendance_status in ('JOINED','CHECKED_IN')),
  checked_in_at timestamptz,
  check_in_method text check(check_in_method in ('NFC','QR')),
  check_in_device_id uuid references public.check_in_devices(id),
  primary key(user_id,activity_id)
);

create table if not exists public.check_in_events (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null references public.check_in_devices(id),
  method text not null check(method in ('NFC','QR')),
  checked_in_at timestamptz not null default now()
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null unique references public.activities(id) on delete cascade,
  status text not null default 'ACTIVE' check(status in ('ACTIVE','CLOSED')),
  scheduled_close_at timestamptz,
  closed_at timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id),
  sender_id uuid not null references auth.users(id),
  content text not null check(length(content) between 1 and 3000),
  sent_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id),
  activity_id uuid not null references public.activities(id),
  reason text not null,
  status text not null default 'OPEN',
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_status_time on public.activities(status, end_at);
create index if not exists idx_messages_chat_time on public.messages(chat_id, sent_at);
create index if not exists idx_participations_attendance on public.participations(activity_id, attendance_status);
create index if not exists idx_check_in_devices_activity on public.check_in_devices(activity_id);
create index if not exists idx_check_in_events_activity_time on public.check_in_events(activity_id, checked_in_at);

alter table public.activities enable row level security;
alter table public.categories enable row level security;
alter table public.participations enable row level security;
alter table public.check_in_devices enable row level security;
alter table public.check_in_credentials enable row level security;
alter table public.check_in_events enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

create policy "public can discover activities" on public.activities
  for select to anon, authenticated using (status = 'ACTIVE');
create policy "organizer may create activity" on public.activities
  for insert to authenticated with check (organizer_id = auth.uid());
create policy "organizer may edit activity" on public.activities
  for update to authenticated using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
create policy "read categories" on public.categories
  for select to anon, authenticated using (true);
create policy "own participation reads" on public.participations
  for select to authenticated using (
    user_id = auth.uid()
    or exists (
      select 1 from public.activities a
      where a.id = participations.activity_id and a.organizer_id = auth.uid()
    )
  );
create policy "own participation leave" on public.participations
  for delete to authenticated using (user_id = auth.uid());
create policy "chat access for participants" on public.chats
  for select to authenticated using (
    exists (
      select 1 from public.participations p
      where p.activity_id = chats.activity_id and p.user_id = auth.uid()
    )
  );
create policy "message read for participants" on public.messages
  for select to authenticated using (
    exists (
      select 1 from public.chats c
      join public.participations p on p.activity_id = c.activity_id
      where c.id = messages.chat_id and p.user_id = auth.uid()
    )
  );
create policy "message create for active chat participants" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid() and exists (
      select 1 from public.chats c
      join public.activities a on a.id = c.activity_id
      join public.participations p on p.activity_id = a.id
      where c.id = messages.chat_id and p.user_id = auth.uid()
        and c.status = 'ACTIVE'
        and a.status <> 'CANCELLED'
        and now() < coalesce(c.scheduled_close_at, a.end_at + interval '24 hours')
    )
  );
create policy "own reports" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());

-- Atomic Join procedure: lock the activity row so capacity checks cannot race.
create or replace function public.join_activity(p_activity_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_act public.activities%rowtype;
  v_count integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into v_act from public.activities where id = p_activity_id for update;
  if not found or v_act.status <> 'ACTIVE' or v_act.end_at <= now() then
    raise exception 'activity not joinable';
  end if;
  if exists (select 1 from public.participations where user_id = auth.uid() and activity_id = p_activity_id) then
    raise exception 'already joined';
  end if;
  select count(*) into v_count from public.participations where activity_id = p_activity_id;
  if v_act.capacity is not null and v_count >= v_act.capacity then
    raise exception 'activity full';
  end if;
  insert into public.participations(user_id,activity_id) values (auth.uid(),p_activity_id);
end $$;
revoke all on function public.join_activity(uuid) from public, anon;
grant execute on function public.join_activity(uuid) to authenticated;



-- Instructor-requested hardware check-in procedure.
-- The ESP32 calls FastAPI with X-Device-Key. FastAPI forwards only the
-- per-device secret and scanned credential to this RPC using the anon client.
-- Real university card identifiers are not required for the prototype.
create or replace function public.hardware_check_in(
  p_activity_id uuid,
  p_device_key text,
  p_credential_value text,
  p_method text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_activity public.activities%rowtype;
  v_device public.check_in_devices%rowtype;
  v_user_id uuid;
  v_participation public.participations%rowtype;
  v_checked_at timestamptz;
  v_method text := upper(p_method);
begin
  if p_device_key is null or length(p_device_key) < 16 then
    raise exception 'invalid device key';
  end if;

  if v_method not in ('NFC','QR') then
    raise exception 'unsupported check-in method';
  end if;

  select * into v_device
  from public.check_in_devices
  where activity_id = p_activity_id
    and enabled = true
    and device_secret_hash = encode(extensions.digest(p_device_key, 'sha256'), 'hex')
  limit 1;

  if not found then
    raise exception 'unauthorized device';
  end if;

  select * into v_activity
  from public.activities
  where id = p_activity_id
  for update;

  if not found or v_activity.status <> 'ACTIVE'
     or now() < v_activity.start_at
     or now() > v_activity.end_at then
    raise exception 'activity check-in is closed';
  end if;

  select c.user_id into v_user_id
  from public.check_in_credentials c
  where c.credential_type = v_method
    and c.credential_hash = encode(extensions.digest(p_credential_value, 'sha256'), 'hex')
  limit 1;

  if v_user_id is null then
    raise exception 'unknown credential';
  end if;

  select * into v_participation
  from public.participations
  where user_id = v_user_id and activity_id = p_activity_id
  for update;

  if not found then
    raise exception 'user has not joined activity';
  end if;

  if v_participation.attendance_status = 'CHECKED_IN' then
    return jsonb_build_object(
      'checked_in', true,
      'duplicate', true,
      'user_id', v_user_id,
      'activity_id', p_activity_id,
      'attendance_status', 'CHECKED_IN',
      'checked_in_at', v_participation.checked_in_at
    );
  end if;

  v_checked_at := now();

  update public.participations
  set attendance_status = 'CHECKED_IN',
      checked_in_at = v_checked_at,
      check_in_method = v_method,
      check_in_device_id = v_device.id
  where user_id = v_user_id and activity_id = p_activity_id;

  insert into public.check_in_events(activity_id, user_id, device_id, method, checked_in_at)
  values(p_activity_id, v_user_id, v_device.id, v_method, v_checked_at);

  return jsonb_build_object(
    'checked_in', true,
    'duplicate', false,
    'user_id', v_user_id,
    'activity_id', p_activity_id,
    'attendance_status', 'CHECKED_IN',
    'checked_in_at', v_checked_at
  );
end $$;

revoke all on function public.hardware_check_in(uuid,text,text,text) from public;
grant execute on function public.hardware_check_in(uuid,text,text,text) to anon, authenticated;

-- One chat per activity. RLS-protected actions still go via authorized backend.
create or replace function public.create_activity_chat()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.chats(activity_id) values(new.id);
  return new;
end $$;
create trigger activity_chat_on_insert
after insert on public.activities
for each row execute function public.create_activity_chat();

-- TODO: device provisioning UI/credential enrollment, scheduled completion/closure, cancellation and admin moderation jobs,
-- RLS tests, FK cascade policy review, exact auth flows and deploy migration procedure.
