-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.
-- This migration adds station modes (EVENT / temporary ENROLLMENT), the private
-- enrollment scan buffer and distinct device refusals (UNKNOWN_CARD / NOT_REGISTERED).
-- It does not drop tables or delete data (except enrollment scans older than 2 minutes)
-- and grants no table privilege. Safe to replay.
begin;

alter table public.stations
  add column if not exists managed_by uuid references auth.users(id),
  add column if not exists enrollment_until timestamptz;

create table if not exists private.station_scans (
  station_id uuid primary key references public.stations(id) on delete cascade,
  card_uid text not null check (card_uid ~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$'),
  scanned_at timestamptz not null default now()
);
alter table private.station_scans enable row level security;
revoke all on private.station_scans from public, anon, authenticated;

create or replace function private.manages_station(p_station_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select private.is_admin() and exists (
  select 1 from public.stations s where s.id = p_station_id and s.enabled
  and (s.managed_by is null or s.managed_by = auth.uid())
) $$;

create or replace function public.enroll_card(p_user_id uuid, p_card_uid text) returns jsonb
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

create or replace function public.enroll_card_for_username(p_username text, p_card_uid text) returns jsonb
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

create or replace function public.admin_stations() returns jsonb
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

create or replace function public.set_station_mode(p_station_id uuid, p_mode text) returns jsonb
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
       and now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at and now() < v_act.end_at
       and now() >= v_act.start_at - interval '15 minutes'
       and now() < v_act.start_at + interval '30 minutes',false));
end $$;

create or replace function public.hardware_enrollment_scan(p_device_key text, p_card_uid text) returns jsonb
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

create or replace function public.hardware_check_in(p_activity_id uuid, p_device_key text, p_card_uid text) returns jsonb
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

-- Explicit callable surface: the helper stays private, 3 admin functions, 1 device function.
revoke all on function private.manages_station(uuid) from public, anon, authenticated;
revoke all on function public.admin_stations(), public.set_station_mode(uuid,text),
  public.enroll_card_for_username(text,text), public.hardware_enrollment_scan(text,text)
  from public, anon, authenticated;
grant execute on function public.admin_stations(), public.set_station_mode(uuid,text),
  public.enroll_card_for_username(text,text) to authenticated;
grant execute on function public.hardware_enrollment_scan(text,text) to anon;

commit;
