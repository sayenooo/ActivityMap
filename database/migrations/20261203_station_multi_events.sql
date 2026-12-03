-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.
-- Apply AFTER 20261203_station_modes.sql, then 20261203_checkin_no_limits.sql.
-- Replaying either of them afterwards restores single-event functions (and
-- checkin_no_limits fails if a TEST event exists): run this file again in that case.
-- This migration lets a station carry several events at once (public.station_activities,
-- existing assignments moved there) and adds a check-in mode per event:
-- STANDARD (window + registration) or TEST ("user check": every card, no window, admins only).
-- It replaces one check constraint and eight functions, adds two functions, moves
-- station assignments (stations.activity_id is set to null and kept), deletes no
-- other data and grants no table privilege. Safe to replay.
begin;

alter table public.activities
  add column if not exists check_in_mode text not null default 'STANDARD';

-- The window check is anonymous: find it by its definition. The mode check is
-- recreated too, so a replay never stacks duplicates.
do $$
declare v_name text;
begin
  for v_name in
    select conname from pg_constraint
    where conrelid = 'public.activities'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) like '%check_in_opens_at%' or pg_get_constraintdef(oid) like '%check_in_mode%')
  loop
    execute format('alter table public.activities drop constraint %I', v_name);
  end loop;
end $$;

alter table public.activities add check (check_in_mode in ('STANDARD','TEST'));
alter table public.activities add
  check ((check_in_mode = 'TEST' and attendance_enabled and check_in_opens_at is null and check_in_closes_at is null)
      or (check_in_mode = 'STANDARD' and (
            (attendance_enabled and check_in_opens_at is not null and check_in_closes_at is not null and check_in_opens_at < check_in_closes_at)
         or (not attendance_enabled and check_in_opens_at is null and check_in_closes_at is null))));

-- Events carried by a station (several at once). Read and written only through functions.
create table if not exists public.station_activities (
  station_id uuid not null references public.stations(id) on delete cascade,
  activity_id uuid not null references public.activities(id),
  assigned_by uuid not null references auth.users(id),
  assigned_at timestamptz not null default now(),
  primary key (station_id, activity_id)
);
create index if not exists station_activities_by_activity on public.station_activities(activity_id);
alter table public.station_activities enable row level security;
revoke all on public.station_activities from public, anon, authenticated;

-- Existing assignments move to the link table. stations.activity_id is then cleared:
-- otherwise a replay would bring back a link removed in the meantime.
insert into public.station_activities(station_id, activity_id, assigned_by)
  select s.id, s.activity_id, a.organizer_id from public.stations s join public.activities a on a.id = s.activity_id
  on conflict do nothing;
update public.stations set activity_id = null where activity_id is not null;

create or replace function private.station_event_live(p_activity_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.activities a where a.id = p_activity_id
  and a.status = 'ACTIVE' and a.hidden_at is null and a.attendance_enabled
  and (a.check_in_mode = 'TEST' or greatest(a.end_at, a.check_in_closes_at) > now())
) $$;

create or replace function public.save_activity(p_activity_id uuid, p_details jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.activities%rowtype;
  v_new public.activities%rowtype;
  v_id uuid := coalesce(p_activity_id, gen_random_uuid());
  v_mode text;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_activity_id is not null then
    select * into v_old from public.activities where id = p_activity_id for update;
    if not found or v_old.organizer_id <> auth.uid() then raise exception 'owner required' using errcode = '42501'; end if;
    if v_old.status <> 'ACTIVE' or v_old.end_at <= now() or v_old.hidden_at is not null then raise exception 'event is closed'; end if;
  end if;
  v_new := jsonb_populate_record(null::public.activities, p_details);
  -- An absent mode keeps the stored one: older clients do not send it.
  v_mode := coalesce(v_new.check_in_mode, v_old.check_in_mode, 'STANDARD');
  -- "User check" accepts every card: administrators only, checked on every save.
  if v_mode = 'TEST' and not private.is_admin() then raise exception 'administrator required' using errcode = '42501'; end if;
  if v_new.capacity is not null and v_new.capacity < (
    select count(*) from public.participations where activity_id = v_id and left_at is null
  ) then raise exception 'capacity is below current membership' using errcode = '22023'; end if;
  if p_activity_id is null then
    insert into public.activities(id, organizer_id, title, description, category, latitude, longitude,
      location_name, start_at, end_at, capacity, registration_open, attendance_enabled, check_in_opens_at, check_in_closes_at,
      check_in_mode)
    values(v_id, auth.uid(), v_new.title, coalesce(v_new.description,''), v_new.category, v_new.latitude, v_new.longitude,
      v_new.location_name, v_new.start_at, v_new.end_at, v_new.capacity, coalesce(v_new.registration_open,true),
      coalesce(v_new.attendance_enabled,false), v_new.check_in_opens_at, v_new.check_in_closes_at, v_mode);
    insert into public.chats(activity_id) values(v_id);
  else
    update public.activities set title=v_new.title, description=coalesce(v_new.description,''), category=v_new.category,
      latitude=v_new.latitude, longitude=v_new.longitude, location_name=v_new.location_name,
      start_at=v_new.start_at, end_at=v_new.end_at, capacity=v_new.capacity,
      registration_open=coalesce(v_new.registration_open,true), attendance_enabled=coalesce(v_new.attendance_enabled,false),
      check_in_opens_at=v_new.check_in_opens_at, check_in_closes_at=v_new.check_in_closes_at, check_in_mode=v_mode where id=v_id;
  end if;
  select * into v_new from public.activities where id=v_id;
  return to_jsonb(v_new);
end $$;

-- Caller holds the activity row lock and has already checked organizer/device identity.
create or replace function private.record_arrival(p_activity_id uuid, p_user_id uuid, p_method text, p_station_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_p public.participations%rowtype; v_duplicate boolean;
begin
  select * into v_act from public.activities where id=p_activity_id;
  if not found or v_act.hidden_at is not null or v_act.status <> 'ACTIVE' or not v_act.attendance_enabled
     -- The organizer's window is the only time limit; it may outlast end_at. A TEST event has no window.
     or (v_act.check_in_mode <> 'TEST' and (now() < v_act.check_in_opens_at or now() >= v_act.check_in_closes_at)) then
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

create or replace function public.admin_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  return jsonb_build_object('server_now',now(),'stations',coalesce((select jsonb_agg(jsonb_build_object(
      'id',s.id,'label',s.label,
      'mode',case when s.enrollment_until > now() then 'ENROLLMENT' else 'EVENT' end,
      'enrollment_until',case when s.enrollment_until > now() then s.enrollment_until end,
      -- Legacy fields: the first live event, oldest link first.
      'activity_id',ev.first_id,'activity_title',ev.first_title,
      'activities',coalesce(ev.events,'[]'::jsonb),
      'last_scan',case when sc.station_id is null then null else jsonb_build_object(
        'card_uid',sc.card_uid,'scanned_at',sc.scanned_at,
        'already_linked',exists(select 1 from public.card_links l
          where l.card_hash=encode(extensions.digest(sc.card_uid,'sha256'),'hex'))) end
    ) order by s.label, s.id)
    from public.stations s
    cross join lateral (
      select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'check_in_mode',a.check_in_mode,
          'organizer_is_me',a.organizer_id=auth.uid()) order by sa.assigned_at, sa.activity_id) as events,
        (array_agg(a.id order by sa.assigned_at, sa.activity_id))[1] as first_id,
        (array_agg(a.title order by sa.assigned_at, sa.activity_id))[1] as first_title
      from public.station_activities sa join public.activities a on a.id=sa.activity_id
      where sa.station_id=s.id and private.station_event_live(sa.activity_id)
    ) ev
    left join private.station_scans sc on sc.station_id=s.id
    where s.enabled and (s.managed_by is null or s.managed_by=auth.uid())),'[]'::jsonb));
end $$;

create or replace function public.available_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  -- available: the caller may add an event (no live event of another organizer, or the caller manages the station).
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,
    'activities',coalesce(ev.events,'[]'::jsonb),'activity_id',ev.first_id,
    'available',not coalesce(ev.foreign_live,false) or private.manages_station(s.id)) order by s.label, s.id)
    from public.stations s
    cross join lateral (
      select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'check_in_mode',a.check_in_mode,
          'mine',a.organizer_id=auth.uid()) order by sa.assigned_at, sa.activity_id) as events,
        (array_agg(a.id order by sa.assigned_at, sa.activity_id))[1] as first_id,
        bool_or(a.organizer_id <> auth.uid()) as foreign_live
      from public.station_activities sa join public.activities a on a.id=sa.activity_id
      where sa.station_id=s.id and private.station_event_live(sa.activity_id)
    ) ev
    where s.enabled),'[]'::jsonb);
end $$;

create or replace function public.assign_station(p_station_id uuid, p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_act public.activities%rowtype;
begin
  select * into v_station from public.stations where id=p_station_id and enabled for update;
  if not found then raise exception 'station unavailable' using errcode='P0002'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or auth.uid() is null or v_act.organizer_id <> auth.uid() then raise exception 'owner required' using errcode='42501'; end if;
  -- STANDARD: live until the later of its end and its check-in close; TEST: while ACTIVE.
  if not private.station_event_live(p_activity_id) then raise exception 'event not eligible'; end if;
  -- Finished events leave the station by themselves.
  delete from public.station_activities where station_id=p_station_id and not private.station_event_live(activity_id);
  if exists (
    select 1 from public.station_activities sa join public.activities a on a.id=sa.activity_id
    where sa.station_id=p_station_id and a.organizer_id <> auth.uid()
  ) and not private.manages_station(p_station_id) then raise exception 'station is assigned to another active event'; end if;
  -- Assigning again is idempotent and keeps the original order.
  insert into public.station_activities(station_id,activity_id,assigned_by) values(p_station_id,p_activity_id,auth.uid())
    on conflict do nothing;
  return jsonb_build_object('assigned',true,'station_id',p_station_id,'activity_id',p_activity_id,
    'activity_ids',(select jsonb_agg(activity_id order by assigned_at, activity_id)
      from public.station_activities where station_id=p_station_id));
end $$;

create or replace function public.unassign_station(p_station_id uuid, p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.stations where id=p_station_id and enabled for update;
  if not found then raise exception 'station unavailable' using errcode='P0002'; end if;
  if not (private.is_organizer(p_activity_id) or private.manages_station(p_station_id)) then
    raise exception 'owner required' using errcode='42501';
  end if;
  delete from public.station_activities where station_id=p_station_id and activity_id=p_activity_id;
  if not found then raise exception 'assignment not found' using errcode='P0002'; end if;
  return jsonb_build_object('unassigned',true,'station_id',p_station_id,'activity_id',p_activity_id);
end $$;

create or replace function public.hardware_assignment(p_device_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_enrollment boolean; v_events jsonb; v_count integer;
begin
  v_station := private.station_for_key(p_device_key);
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  v_enrollment := coalesce(v_station.enrollment_until > now(),false);
  -- Live events, oldest link first. A TEST event is always open.
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'check_in_mode',a.check_in_mode,
      'check_in_open',a.check_in_mode='TEST' or coalesce(now() >= a.check_in_opens_at and now() < a.check_in_closes_at,false))
      order by sa.assigned_at, sa.activity_id),'[]'::jsonb)
    into v_events
    from public.station_activities sa join public.activities a on a.id=sa.activity_id
    where sa.station_id=v_station.id and private.station_event_live(sa.activity_id);
  v_count := jsonb_array_length(v_events);
  -- The device keeps one activity_id: the first event, stable when another one is added.
  return jsonb_build_object('station_id',v_station.id,'label',v_station.label,
    'activity_id',v_events->0->'id',
    'title',case when v_count = 0 then null when v_count = 1 then v_events->0->'title' else to_jsonb(v_count || ' events') end,
    'mode',case when v_enrollment then 'ENROLLMENT' else 'EVENT' end,
    'check_in_open',not v_enrollment and exists(select 1 from jsonb_array_elements(v_events) e
       where (e.value->>'check_in_open')::boolean),
    'events',v_events);
end $$;

create or replace function public.hardware_check_in(p_activity_id uuid, p_device_key text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_station public.stations%rowtype; v_user_id uuid; v_event record; v_member boolean;
  v_arrival jsonb; v_first jsonb; v_first_accepted uuid; v_accepted jsonb := '[]'::jsonb;
  v_closed boolean := false; v_written integer := 0; v_duplicates integer := 0;
begin
  v_station := private.station_for_key(p_device_key);
  -- Lock and recheck the current assignment after waiting for any concurrent reassignment.
  select * into v_station from public.stations where id=v_station.id for update;
  -- The device sends one live event of the station (the first one); the scan counts for all of them.
  if not v_station.enabled or not exists(select 1 from public.station_activities
      where station_id=v_station.id and activity_id=p_activity_id and private.station_event_live(activity_id)) then
    raise exception 'stale assignment';
  end if;
  if v_station.device_secret_hash <> encode(extensions.digest(p_device_key,'sha256'),'hex') then raise exception 'device denied' using errcode='42501'; end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  if v_station.enrollment_until > now() then raise exception 'station in enrollment mode' using errcode='P0001'; end if;
  -- Fixed lock order (by id): no deadlock with another station or an organizer action.
  perform 1 from public.activities where id in (select sa.activity_id from public.station_activities sa
    where sa.station_id=v_station.id and private.station_event_live(sa.activity_id)) order by id for update;
  -- Refusals are answers (HTTP 200) for the device, without any personal data.
  select user_id into v_user_id from public.card_links where card_hash=encode(extensions.digest(upper(p_card_uid),'sha256'),'hex');
  for v_event in
    select a.id, a.check_in_mode,
      coalesce(now() >= a.check_in_opens_at and now() < a.check_in_closes_at,false) as window_open
    from public.station_activities sa join public.activities a on a.id=sa.activity_id
    where sa.station_id=v_station.id and private.station_event_live(sa.activity_id)
    order by sa.assigned_at, sa.activity_id
  loop
    v_member := v_user_id is not null and exists(select 1 from public.participations
      where activity_id=v_event.id and user_id=v_user_id and left_at is null);
    -- TEST accepts every card and records only an active participant; nothing is created.
    if v_event.check_in_mode='TEST' or (v_member and v_event.window_open) then
      v_arrival := null;
      if v_member then
        v_arrival := private.record_arrival(v_event.id,v_user_id,'RFID',v_station.id);
        v_first := coalesce(v_first,v_arrival);
        v_written := v_written + 1;
        if (v_arrival->>'duplicate')::boolean then v_duplicates := v_duplicates + 1; end if;
      end if;
      v_first_accepted := coalesce(v_first_accepted,v_event.id);
      v_accepted := v_accepted || jsonb_build_array(jsonb_build_object('activity_id',v_event.id,
        'recorded',v_arrival is not null,'duplicate',coalesce((v_arrival->>'duplicate')::boolean,false)));
    elsif v_member then
      v_closed := true;
    end if;
  end loop;
  if v_first_accepted is not null then
    return coalesce(v_first,jsonb_build_object('checked_in',true,'activity_id',v_first_accepted))
      || jsonb_build_object('duplicate',v_written > 0 and v_duplicates = v_written,'accepted',v_accepted);
  end if;
  -- No event accepted: the most precise refusal.
  if v_user_id is null then return jsonb_build_object('checked_in',false,'reason','UNKNOWN_CARD'); end if;
  if v_closed then raise exception 'check-in window is closed'; end if;
  return jsonb_build_object('checked_in',false,'reason','NOT_REGISTERED');
end $$;

-- Explicit callable surface: the helper stays private; replaced functions keep their grants.
revoke all on function private.station_event_live(uuid) from public, anon, authenticated;
revoke all on function public.unassign_station(uuid,uuid) from public, anon, authenticated;
grant execute on function public.unassign_station(uuid,uuid) to authenticated;

commit;
