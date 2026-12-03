-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.
-- Apply AFTER 20261203_station_modes.sql (file names do not sort in that order).
-- Replaying station_modes afterwards would restore the old hardware_assignment:
-- run this file again in that case.
-- This migration removes every limit on the choice of event and check-in times:
-- only end_at > start_at and check_in_opens_at < check_in_closes_at remain.
-- A check-in window may outlast end_at; check-in and station assignment then
-- stay usable until greatest(end_at, check_in_closes_at).
-- It replaces one check constraint and five functions, deletes no data and
-- changes no privilege. Safe to replay.
begin;

-- The baseline check is anonymous: find it by its definition.
do $$
declare v_name text;
begin
  for v_name in
    select conname from pg_constraint
    where conrelid = 'public.activities'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%check_in_opens_at%'
  loop
    execute format('alter table public.activities drop constraint %I', v_name);
  end loop;
end $$;

alter table public.activities add
  check ((attendance_enabled and check_in_opens_at is not null and check_in_closes_at is not null
          and check_in_opens_at < check_in_closes_at)
      or (not attendance_enabled and check_in_opens_at is null and check_in_closes_at is null));

create or replace function public.save_activity(p_activity_id uuid, p_details jsonb) returns jsonb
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

-- Caller holds the activity row lock and has already checked organizer/device identity.
create or replace function private.record_arrival(p_activity_id uuid, p_user_id uuid, p_method text, p_station_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_p public.participations%rowtype; v_duplicate boolean;
begin
  select * into v_act from public.activities where id=p_activity_id;
  if not found or v_act.hidden_at is not null or v_act.status <> 'ACTIVE' or not v_act.attendance_enabled
     -- The organizer's window is the only time limit; it may outlast end_at.
     or now() < v_act.check_in_opens_at or now() >= v_act.check_in_closes_at then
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

create or replace function public.available_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,'activity_id',s.activity_id,
    'available',a.id is null or a.status <> 'ACTIVE' or greatest(a.end_at,a.check_in_closes_at) <= now() or a.hidden_at is not null))
    from public.stations s left join public.activities a on a.id=s.activity_id where s.enabled),'[]'::jsonb);
end $$;

create or replace function public.assign_station(p_station_id uuid, p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_act public.activities%rowtype;
begin
  select * into v_station from public.stations where id=p_station_id and enabled for update;
  if not found then raise exception 'station unavailable' using errcode='P0002'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or auth.uid() is null or v_act.organizer_id <> auth.uid() then raise exception 'owner required' using errcode='42501'; end if;
  -- For stations, an event stays active until the later of its end and its check-in close.
  if not v_act.attendance_enabled or v_act.status <> 'ACTIVE' or greatest(v_act.end_at,v_act.check_in_closes_at) <= now() or v_act.hidden_at is not null then raise exception 'event not eligible'; end if;
  if v_station.activity_id is distinct from p_activity_id and exists (
    select 1 from public.activities where id=v_station.activity_id and status='ACTIVE' and greatest(end_at,check_in_closes_at) > now() and hidden_at is null
  ) then raise exception 'station is assigned to another active event'; end if;
  update public.stations set activity_id=p_activity_id where id=p_station_id;
  return jsonb_build_object('assigned',true,'station_id',p_station_id,'activity_id',p_activity_id);
end $$;

create or replace function public.hardware_assignment(p_device_key text) returns jsonb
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
       and now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at,false));
end $$;

commit;
