-- Campus pilot baseline, 15 October 2026. Apply ONCE to a fresh test project.
-- This is not an in-place migration of the old prototype; existing tables cause rollback.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create table private.admins (user_id uuid primary key references auth.users(id));

-- Unique account handles. The private lookup secret must be provisioned
-- separately at deploy time; never include it in a source-controlled schema.
create table if not exists public.account_usernames (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  created_at timestamptz not null default now()
);
alter table public.account_usernames enable row level security;
revoke all on public.account_usernames from public, anon, authenticated;

create table if not exists private.username_lookup_keys (
  id boolean primary key default true check (id),
  sha256_hex text not null check (sha256_hex ~ '^[0-9a-f]{64}$')
);
revoke all on private.username_lookup_keys from public, anon, authenticated;

create or replace function private.record_signup_username()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  v_name := lower(btrim(coalesce(to_jsonb(new)->'raw_user_meta_data'->>'username', '')));
  if v_name <> '' then
    if v_name !~ '^[a-z][a-z0-9_]{2,29}$' then
      raise exception 'invalid username' using errcode = '23514';
    end if;
    insert into public.account_usernames(user_id, username) values (new.id, v_name);
  end if;
  return new;
end $$;

drop trigger if exists activitymap_signup_username on auth.users;
create trigger activitymap_signup_username after insert on auth.users
for each row execute function private.record_signup_username();

create or replace function public.claim_username(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_name text := lower(btrim(coalesce(p_username, '')));
begin
  if auth.uid() is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if v_name !~ '^[a-z][a-z0-9_]{2,29}$' then
    raise exception 'invalid username' using errcode = '23514';
  end if;
  insert into public.account_usernames(user_id, username)
    values (auth.uid(), v_name)
    on conflict (user_id) do update set username = excluded.username;
  return v_name;
end $$;

create or replace function public.my_username()
returns text language sql stable security definer set search_path = '' as $$
  select username from public.account_usernames where user_id = auth.uid()
$$;

create or replace function public.login_email_for_username(
  p_username text, p_secret text
) returns text language plpgsql stable security definer set search_path = '' as $$
declare v_email text;
begin
  -- Do not expose auth.users.email through the public PostgREST API.
  if p_secret is null or length(p_secret) <> 64 or not exists(
    select 1 from private.username_lookup_keys
    where id is true
      and sha256_hex = encode(extensions.digest(p_secret, 'sha256'), 'hex')
  ) then
    raise exception 'unauthorized lookup' using errcode = '42501';
  end if;
  select u.email into v_email
  from public.account_usernames h join auth.users u on u.id = h.user_id
  where h.username = lower(btrim(coalesce(p_username, '')))
  limit 1;
  return v_email;
end $$;

revoke all on function public.claim_username(text), public.my_username(),
  public.login_email_for_username(text,text) from public, anon, authenticated;
grant execute on function public.claim_username(text), public.my_username() to authenticated;
-- PostgREST can call this only with the separate server-side secret.
-- Do NOT add it to EXPO_PUBLIC variables, app.json, repository, or mobile code.
grant execute on function public.login_email_for_username(text,text) to anon;

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 3000),
  category text not null check (length(trim(category)) between 1 and 60),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location_name text not null check (length(trim(location_name)) between 1 and 200),
  start_at timestamptz not null,
  end_at timestamptz not null,
  capacity integer check (capacity > 0),
  registration_open boolean not null default true,
  attendance_enabled boolean not null default false,
  check_in_opens_at timestamptz,
  check_in_closes_at timestamptz,
  status text not null default 'ACTIVE' check (status in ('ACTIVE','COMPLETED','CANCELLED')),
  cancelled_at timestamptz,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_at > start_at),
  check ((attendance_enabled and check_in_opens_at is not null and check_in_closes_at is not null
          and check_in_opens_at < check_in_closes_at and check_in_closes_at <= end_at
          and check_in_opens_at >= start_at - interval '15 minutes'
          and check_in_closes_at <= start_at + interval '30 minutes')
      or (not attendance_enabled and check_in_opens_at is null and check_in_closes_at is null)),
  check ((status = 'CANCELLED') = (cancelled_at is not null))
);
create table public.stations (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  device_secret_hash text not null unique,
  activity_id uuid references public.activities(id),
  enabled boolean not null default true,
  -- Admin who manages this station; null = any admin.
  managed_by uuid references auth.users(id),
  -- Temporary enrollment mode: ENROLLMENT while enrollment_until > now(), EVENT otherwise.
  enrollment_until timestamptz
);
create table public.card_links (
  card_hash text primary key,
  user_id uuid not null references auth.users(id),
  enrolled_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
-- Last card scanned by a station in enrollment mode. Plain UID (the admin must read it),
-- so: private schema, no privilege for API roles, one row per station, visible 2 minutes, purged often.
create table private.station_scans (
  station_id uuid primary key references public.stations(id) on delete cascade,
  card_uid text not null check (card_uid ~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$'),
  scanned_at timestamptz not null default now()
);
create table public.participations (
  user_id uuid not null references auth.users(id),
  activity_id uuid not null references public.activities(id),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  attendance_status text not null default 'JOINED' check (attendance_status in ('JOINED','CHECKED_IN')),
  checked_in_at timestamptz,
  check_in_method text check (check_in_method in ('RFID','MANUAL')),
  station_id uuid references public.stations(id),
  confirmed_by uuid references auth.users(id),
  primary key (user_id, activity_id),
  check ((attendance_status = 'JOINED' and checked_in_at is null and check_in_method is null)
      or (attendance_status = 'CHECKED_IN' and checked_in_at is not null and check_in_method is not null))
);
create table public.chats (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null unique references public.activities(id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id),
  sender_id uuid not null references auth.users(id),
  content text not null check (length(trim(content)) between 1 and 3000),
  sender_name text not null default 'Participant' check (char_length(btrim(sender_name)) between 1 and 80),
  sent_at timestamptz not null default now()
);
create index activities_discovery on public.activities(status, end_at);
create index participants_by_event on public.participations(activity_id, left_at);
create index messages_by_chat on public.messages(chat_id, sent_at);

create function private.is_admin() returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.admins where user_id = auth.uid()) $$;
create function private.is_organizer(p_activity_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.activities where id = p_activity_id and organizer_id = auth.uid()) $$;
create function private.is_member(p_activity_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.participations where activity_id = p_activity_id and user_id = auth.uid() and left_at is null) $$;
create function private.chat_readable(p_activity_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.activities a where a.id = p_activity_id and a.hidden_at is null
  and (private.is_member(a.id) or a.organizer_id = auth.uid())
  and now() < case when a.status = 'CANCELLED' then a.cancelled_at else a.end_at end + interval '20 hours'
) $$;
create function private.manages_station(p_station_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select private.is_admin() and exists (
  select 1 from public.stations s where s.id = p_station_id and s.enabled
  and (s.managed_by is null or s.managed_by = auth.uid())
) $$;

alter table private.admins enable row level security;
alter table private.station_scans enable row level security;
alter table public.activities enable row level security;
alter table public.stations enable row level security;
alter table public.card_links enable row level security;
alter table public.participations enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
revoke all on public.activities, public.stations, public.card_links, public.participations,
  public.chats, public.messages from public, anon, authenticated;
revoke all on private.admins from public, anon, authenticated;
revoke all on private.station_scans from public, anon, authenticated;
grant select on public.activities to anon, authenticated;
grant select on public.participations, public.chats, public.messages to authenticated;
create policy discover_activity on public.activities for select to anon, authenticated using (
  hidden_at is null and ((status = 'ACTIVE' and end_at > now()) or organizer_id = auth.uid() or private.is_member(id))
);
create policy own_or_organizer_attendance on public.participations for select to authenticated using (
  user_id = auth.uid() or private.is_organizer(activity_id)
);
create policy participant_chat on public.chats for select to authenticated using (private.chat_readable(activity_id));
create policy participant_messages on public.messages for select to authenticated using (
  exists (select 1 from public.chats c where c.id = chat_id and private.chat_readable(c.activity_id))
);
-- No client writes to tables. All mutations below recheck authorization and rules.

create function public.save_activity(p_activity_id uuid, p_details jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.activities%rowtype;
  v_new public.activities%rowtype;
  v_id uuid := coalesce(p_activity_id, gen_random_uuid());
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_activity_id is not null then
    select * into v_old from public.activities where id = p_activity_id for update;
    if not found or v_old.organizer_id <> auth.uid() then raise exception 'owner required' using errcode = '42501'; end if;
    if v_old.status <> 'ACTIVE' or v_old.end_at <= now() or v_old.hidden_at is not null then raise exception 'event is closed'; end if;
  end if;
  v_new := jsonb_populate_record(null::public.activities, p_details);
  if p_activity_id is null or v_new.start_at is distinct from v_old.start_at then
    if v_new.start_at is null or v_new.start_at <= now() or v_new.start_at > now() + interval '14 days' then
      raise exception 'start must be in the next 14 days' using errcode = '22023';
    end if;
  end if;
  if v_new.capacity is not null and v_new.capacity < (
    select count(*) from public.participations where activity_id = v_id and left_at is null
  ) then raise exception 'capacity is below current membership' using errcode = '22023'; end if;
  if p_activity_id is null then
    insert into public.activities(id, organizer_id, title, description, category, latitude, longitude,
      location_name, start_at, end_at, capacity, registration_open, attendance_enabled, check_in_opens_at, check_in_closes_at)
    values(v_id, auth.uid(), v_new.title, coalesce(v_new.description,''), v_new.category, v_new.latitude, v_new.longitude,
      v_new.location_name, v_new.start_at, v_new.end_at, v_new.capacity, coalesce(v_new.registration_open,true),
      coalesce(v_new.attendance_enabled,false), v_new.check_in_opens_at, v_new.check_in_closes_at);
    insert into public.chats(activity_id) values(v_id);
  else
    update public.activities set title=v_new.title, description=coalesce(v_new.description,''), category=v_new.category,
      latitude=v_new.latitude, longitude=v_new.longitude, location_name=v_new.location_name,
      start_at=v_new.start_at, end_at=v_new.end_at, capacity=v_new.capacity,
      registration_open=coalesce(v_new.registration_open,true), attendance_enabled=coalesce(v_new.attendance_enabled,false),
      check_in_opens_at=v_new.check_in_opens_at, check_in_closes_at=v_new.check_in_closes_at where id=v_id;
  end if;
  select * into v_new from public.activities where id=v_id;
  return to_jsonb(v_new);
end $$;

create function public.set_activity_state(p_activity_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_activity public.activities%rowtype;
begin
  select * into v_activity from public.activities where id=p_activity_id for update;
  if not found or auth.uid() is null or v_activity.organizer_id <> auth.uid() then
    raise exception 'owner required' using errcode='42501';
  end if;
  if p_status not in ('COMPLETED','CANCELLED') or v_activity.status <> 'ACTIVE' then raise exception 'invalid transition'; end if;
  update public.activities set status=p_status, registration_open=false,
    cancelled_at=case when p_status='CANCELLED' then now() else null end where id=p_activity_id;
  return jsonb_build_object('status',p_status);
end $$;

create function public.join_activity(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or v_act.hidden_at is not null or v_act.status <> 'ACTIVE' or v_act.end_at <= now() or not v_act.registration_open then
    raise exception 'registration is closed';
  end if;
  if exists(select 1 from public.participations where user_id=auth.uid() and activity_id=p_activity_id and left_at is null) then
    raise exception 'already joined';
  end if;
  if v_act.capacity is not null and (select count(*) from public.participations where activity_id=p_activity_id and left_at is null) >= v_act.capacity then
    raise exception 'activity is full';
  end if;
  insert into public.participations(user_id,activity_id) values(auth.uid(),p_activity_id)
  on conflict (user_id,activity_id) do update set left_at=null, joined_at=now();
  return jsonb_build_object('joined',true,'activity_id',p_activity_id);
end $$;

create function public.leave_activity(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  perform 1 from public.activities where id=p_activity_id for update;
  update public.participations set left_at=now() where activity_id=p_activity_id and user_id=auth.uid() and left_at is null;
  if not found then raise exception 'not joined' using errcode='P0002'; end if;
  return jsonb_build_object('left',true);
end $$;

create function public.chat_access(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_chat_id uuid;
begin
  if not private.chat_readable(p_activity_id) then raise exception 'chat unavailable' using errcode='42501'; end if;
  select * into v_act from public.activities where id=p_activity_id;
  select id into v_chat_id from public.chats where activity_id=p_activity_id;
  return jsonb_build_object('chat_id',v_chat_id, 'status',case when v_act.status='CANCELLED' then 'READ_ONLY' else 'ACTIVE' end,
    'closes_at',case when v_act.status='CANCELLED' then v_act.cancelled_at else v_act.end_at end + interval '20 hours',
    'notice',case when v_act.status='CANCELLED' then 'This activity was cancelled. Chat is read-only for 20 hours.' else null end);
end $$;

create function public.send_message(p_activity_id uuid, p_content text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_msg public.messages%rowtype; v_sender_name text;
begin
  select * into v_act from public.activities where id=p_activity_id for update;
  if not private.chat_readable(p_activity_id) or v_act.status='CANCELLED' then raise exception 'chat is not writable' using errcode='42501'; end if;
  -- User-editable metadata is a nickname only, not authorization.
  v_sender_name := coalesce(nullif(left(btrim(auth.jwt()->'user_metadata'->>'display_name'), 80), ''), 'Participant');
  insert into public.messages(chat_id,sender_id,content,sender_name)
    select id,auth.uid(),trim(p_content),v_sender_name from public.chats where activity_id=p_activity_id returning * into v_msg;
  return to_jsonb(v_msg);
end $$;

create or replace function public.activity_members(p_activity_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_members jsonb;
begin
  if auth.uid() is null or not private.chat_readable(p_activity_id) then
    raise exception 'chat unavailable' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'user_id', m.user_id,
      'display_name', coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'), 80), ''), 'Participant'),
      'role', case when m.is_organizer then 'Organizer' else 'Participant' end
    ) order by m.is_organizer desc, m.joined_at, m.user_id), '[]'::jsonb)
  into v_members
  from (
    select candidate.user_id, candidate.is_organizer, candidate.joined_at
    from (
      select a.organizer_id as user_id, true as is_organizer,
        a.created_at as joined_at
      from public.activities a where a.id = p_activity_id
      union all
      select p.user_id, false as is_organizer, p.joined_at
      from public.participations p
      join public.activities a on a.id = p.activity_id
      where p.activity_id = p_activity_id and p.left_at is null
        and p.user_id <> a.organizer_id
    ) candidate
    order by candidate.is_organizer desc, candidate.joined_at, candidate.user_id
    limit 100
  ) m
  join auth.users u on u.id = m.user_id;
  return v_members;
end $$;

create function public.activity_attendance(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_organizer(p_activity_id) then raise exception 'owner required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(to_jsonb(p) order by p.joined_at) from public.participations p where activity_id=p_activity_id),'[]'::jsonb);
end $$;

-- Caller holds the activity row lock and has already checked organizer/device identity.
create function private.record_arrival(p_activity_id uuid, p_user_id uuid, p_method text, p_station_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_p public.participations%rowtype; v_duplicate boolean;
begin
  select * into v_act from public.activities where id=p_activity_id;
  if not found or v_act.hidden_at is not null or v_act.status <> 'ACTIVE' or not v_act.attendance_enabled
     or now() < v_act.check_in_opens_at or now() >= v_act.check_in_closes_at or now() >= v_act.end_at
     -- Enforce the campus pilot window even for pre-existing legacy rows.
     or now() < v_act.start_at - interval '15 minutes'
     or now() >= v_act.start_at + interval '30 minutes' then
    raise exception 'check-in window is closed';
  end if;
  select * into v_p from public.participations where activity_id=p_activity_id and user_id=p_user_id for update;
  if not found or v_p.left_at is not null then raise exception 'active membership required'; end if;
  v_duplicate := v_p.attendance_status='CHECKED_IN';
  if not v_duplicate then
    update public.participations set attendance_status='CHECKED_IN',checked_in_at=now(),check_in_method=p_method,
      station_id=p_station_id,confirmed_by=case when p_method='MANUAL' then auth.uid() else null end
      where activity_id=p_activity_id and user_id=p_user_id returning * into v_p;
  end if;
  return jsonb_build_object('checked_in',true,'duplicate',v_duplicate,'activity_id',p_activity_id,
    'attendance_status',v_p.attendance_status,'checked_in_at',v_p.checked_in_at,'method',v_p.check_in_method);
end $$;

create function public.manual_check_in(p_activity_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.activities where id=p_activity_id for update;
  if not private.is_organizer(p_activity_id) then raise exception 'owner required' using errcode='42501'; end if;
  return private.record_arrival(p_activity_id,p_user_id,'MANUAL',null);
end $$;

create function public.enroll_card(p_user_id uuid, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  if upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  insert into public.card_links(card_hash,user_id,enrolled_by)
    values(encode(extensions.digest(upper(p_card_uid),'sha256'),'hex'),p_user_id,auth.uid());
  -- The plain UID is no longer needed once the card is linked.
  delete from private.station_scans where card_uid=upper(p_card_uid);
  return jsonb_build_object('enrolled',true,'user_id',p_user_id);
end $$;

create function public.enroll_card_for_username(p_username text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid; v_name text := lower(btrim(coalesce(p_username,'')));
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  -- Exact username only: no prefix search, so accounts cannot be enumerated.
  select user_id into v_user_id from public.account_usernames where username=v_name;
  if not found then raise exception 'username not found' using errcode='P0002'; end if;
  perform public.enroll_card(v_user_id,p_card_uid);
  return jsonb_build_object('enrolled',true,'user_id',v_user_id,'username',v_name);
end $$;

create function public.admin_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  return jsonb_build_object('server_now',now(),'stations',coalesce((select jsonb_agg(jsonb_build_object(
      'id',s.id,'label',s.label,
      'mode',case when s.enrollment_until > now() then 'ENROLLMENT' else 'EVENT' end,
      'enrollment_until',case when s.enrollment_until > now() then s.enrollment_until end,
      'activity_id',s.activity_id,'activity_title',a.title,
      'last_scan',case when sc.station_id is null then null else jsonb_build_object(
        'card_uid',sc.card_uid,'scanned_at',sc.scanned_at,
        'already_linked',exists(select 1 from public.card_links l
          where l.card_hash=encode(extensions.digest(sc.card_uid,'sha256'),'hex'))) end
    ) order by s.label, s.id)
    from public.stations s
    left join public.activities a on a.id=s.activity_id
    left join private.station_scans sc on sc.station_id=s.id
    where s.enabled and (s.managed_by is null or s.managed_by=auth.uid())),'[]'::jsonb));
end $$;

create function public.set_station_mode(p_station_id uuid, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_until timestamptz;
begin
  -- Same error for a missing station and a station managed by someone else.
  if not private.manages_station(p_station_id) then raise exception 'station manager required' using errcode='42501'; end if;
  if p_mode is null or p_mode not in ('EVENT','ENROLLMENT') then raise exception 'invalid station mode' using errcode='22023'; end if;
  update public.stations
    set enrollment_until=case when p_mode='ENROLLMENT' then now() + interval '15 minutes' else null end
    where id=p_station_id returning enrollment_until into v_until;
  delete from private.station_scans where station_id=p_station_id;
  return jsonb_build_object('station_id',p_station_id,'mode',p_mode,'enrollment_until',v_until);
end $$;

create function public.available_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,'activity_id',s.activity_id,
    'available',a.id is null or a.status <> 'ACTIVE' or a.end_at <= now() or a.hidden_at is not null))
    from public.stations s left join public.activities a on a.id=s.activity_id where s.enabled),'[]'::jsonb);
end $$;

create function public.assign_station(p_station_id uuid, p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_act public.activities%rowtype;
begin
  select * into v_station from public.stations where id=p_station_id and enabled for update;
  if not found then raise exception 'station unavailable' using errcode='P0002'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or auth.uid() is null or v_act.organizer_id <> auth.uid() then raise exception 'owner required' using errcode='42501'; end if;
  if not v_act.attendance_enabled or v_act.status <> 'ACTIVE' or v_act.end_at <= now() or v_act.hidden_at is not null then raise exception 'event not eligible'; end if;
  if v_station.activity_id is distinct from p_activity_id and exists (
    select 1 from public.activities where id=v_station.activity_id and status='ACTIVE' and end_at > now() and hidden_at is null
  ) then raise exception 'station is assigned to another active event'; end if;
  update public.stations set activity_id=p_activity_id where id=p_station_id;
  return jsonb_build_object('assigned',true,'station_id',p_station_id,'activity_id',p_activity_id);
end $$;

create function private.station_for_key(p_key text) returns public.stations
language plpgsql stable security definer set search_path = '' as $$
declare v_station public.stations%rowtype;
begin
  if p_key is null or length(p_key) not between 32 and 256 then raise exception 'device denied' using errcode='42501'; end if;
  select * into v_station from public.stations where enabled and device_secret_hash=encode(extensions.digest(p_key,'sha256'),'hex');
  if not found then raise exception 'device denied' using errcode='42501'; end if;
  return v_station;
end $$;

create function public.hardware_assignment(p_device_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_act public.activities%rowtype; v_enrollment boolean;
begin
  v_station := private.station_for_key(p_device_key);
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  v_enrollment := coalesce(v_station.enrollment_until > now(),false);
  select * into v_act from public.activities where id=v_station.activity_id;
  return jsonb_build_object('station_id',v_station.id,'label',v_station.label,'activity_id',v_act.id,'title',v_act.title,
    'mode',case when v_enrollment then 'ENROLLMENT' else 'EVENT' end,
    'check_in_open',not v_enrollment and coalesce(v_act.hidden_at is null and v_act.status='ACTIVE' and v_act.attendance_enabled
       and now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at and now() < v_act.end_at
       and now() >= v_act.start_at - interval '15 minutes'
       and now() < v_act.start_at + interval '30 minutes',false));
end $$;

create function public.hardware_enrollment_scan(p_device_key text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype;
begin
  v_station := private.station_for_key(p_device_key);
  -- Lock so a concurrent switch back to EVENT (which deletes the scan) cannot be overtaken.
  select * into v_station from public.stations where id=v_station.id for update;
  if v_station.enrollment_until is null or v_station.enrollment_until <= now() then
    raise exception 'station not in enrollment mode' using errcode='P0001';
  end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  insert into private.station_scans(station_id,card_uid,scanned_at) values(v_station.id,upper(p_card_uid),now())
    on conflict (station_id) do update set card_uid=excluded.card_uid, scanned_at=excluded.scanned_at;
  return jsonb_build_object('captured',true);
end $$;

create function public.hardware_check_in(p_activity_id uuid, p_device_key text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_user_id uuid;
begin
  v_station := private.station_for_key(p_device_key);
  -- Lock and recheck the current assignment after waiting for any concurrent reassignment.
  select * into v_station from public.stations where id=v_station.id for update;
  if not v_station.enabled or v_station.activity_id is distinct from p_activity_id then raise exception 'stale assignment'; end if;
  if v_station.device_secret_hash <> encode(extensions.digest(p_device_key,'sha256'),'hex') then raise exception 'device denied' using errcode='42501'; end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  if v_station.enrollment_until > now() then raise exception 'station in enrollment mode' using errcode='P0001'; end if;
  perform 1 from public.activities where id=p_activity_id for update;
  -- Refusals are answers (HTTP 200) for the device, without any personal data.
  select user_id into v_user_id from public.card_links where card_hash=encode(extensions.digest(upper(p_card_uid),'sha256'),'hex');
  if not found then return jsonb_build_object('checked_in',false,'reason','UNKNOWN_CARD'); end if;
  if not exists(select 1 from public.participations
      where activity_id=p_activity_id and user_id=v_user_id and left_at is null) then
    return jsonb_build_object('checked_in',false,'reason','NOT_REGISTERED');
  end if;
  return private.record_arrival(p_activity_id,v_user_id,'RFID',v_station.id);
end $$;

create function public.hide_activity(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  update public.activities set hidden_at=now(),registration_open=false where id=p_activity_id;
  if not found then raise exception 'activity not found' using errcode='P0002'; end if;
  return jsonb_build_object('hidden',true);
end $$;

-- Explicit callable surface. Private helpers cannot be invoked over the Data API.
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_member(uuid), private.is_organizer(uuid), private.chat_readable(uuid) to anon, authenticated;
revoke all on function public.save_activity(uuid,jsonb), public.set_activity_state(uuid,text),
  public.join_activity(uuid), public.leave_activity(uuid), public.chat_access(uuid), public.send_message(uuid,text),
  public.activity_members(uuid), public.activity_attendance(uuid), public.manual_check_in(uuid,uuid), public.enroll_card(uuid,text),
  public.available_stations(), public.assign_station(uuid,uuid), public.hardware_assignment(text),
  public.hardware_check_in(uuid,text,text), public.hide_activity(uuid),
  public.admin_stations(), public.set_station_mode(uuid,text), public.enroll_card_for_username(text,text),
  public.hardware_enrollment_scan(text,text) from public, anon, authenticated;
grant execute on function public.save_activity(uuid,jsonb), public.set_activity_state(uuid,text),
  public.join_activity(uuid), public.leave_activity(uuid), public.chat_access(uuid), public.send_message(uuid,text),
  public.activity_members(uuid), public.activity_attendance(uuid), public.manual_check_in(uuid,uuid), public.enroll_card(uuid,text),
  public.available_stations(), public.assign_station(uuid,uuid), public.hide_activity(uuid),
  public.admin_stations(), public.set_station_mode(uuid,text), public.enroll_card_for_username(text,text) to authenticated;
grant execute on function public.hardware_assignment(text), public.hardware_check_in(uuid,text,text),
  public.hardware_enrollment_scan(text,text) to anon;
commit;
