-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.
-- Apply AFTER 20261203_station_modes.sql, 20261203_checkin_no_limits.sql, then 20261203_station_multi_events.sql.
-- Replaying one of them afterwards restores multi-event functions: run this file again in that case.
-- A station carries ONE event at a time and belongs to an account (stations.managed_by:
-- admin or organizer; null = shared pool of all admins). Before applying, review stations
-- with several links:
--   select station_id, count(*) from public.station_activities group by 1 having count(*) > 1;
-- For each such station this migration keeps one link: the live event first, then the most
-- recently assigned one (assigned_at desc, activity_id desc); the other links are deleted.
-- It then adds a unique index on station_activities(station_id), creates the private table
-- private.event_scan_queue (scans for the organizer to review), replaces nine functions and adds five.
-- No column or table is removed; no table privilege is granted. Safe to replay.
begin;

-- One link per station (rule above), then the unique index.
delete from public.station_activities sa using (
  select station_id, activity_id, row_number() over (partition by station_id
    order by private.station_event_live(activity_id) desc, assigned_at desc, activity_id desc) rn
  from public.station_activities) r
where sa.station_id=r.station_id and sa.activity_id=r.activity_id and r.rn>1;
create unique index if not exists station_activities_one_per_station on public.station_activities(station_id);

-- Scans for the organizer to review: one row per (event, card), STANDARD events only.
-- Plain UID only for an unknown card, erased once the card is linked. Private schema,
-- no privilege for API roles, read and written only through functions.
create table if not exists private.event_scan_queue (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  card_hash text not null,
  card_uid text check (card_uid ~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$'),
  user_id uuid references auth.users(id) on delete cascade,
  station_id uuid not null references public.stations(id) on delete cascade,
  first_scanned_at timestamptz not null default now(),
  last_scanned_at timestamptz not null default now(),
  scan_count integer not null default 1,
  unique (activity_id, card_hash),
  check ((user_id is null) = (card_uid is not null))
);
alter table private.event_scan_queue enable row level security;
revoke all on private.event_scan_queue from public, anon, authenticated;

create or replace function private.manages_station(p_station_id uuid) returns boolean language sql stable security definer set search_path = ''
as $$ select auth.uid() is not null and exists (
  select 1 from public.stations s where s.id = p_station_id and s.enabled
  and (s.managed_by = auth.uid() or (s.managed_by is null and private.is_admin()))
) $$;

create or replace function public.admin_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  return jsonb_build_object('server_now',now(),'stations',coalesce((select jsonb_agg(jsonb_build_object(
      'id',s.id,'label',s.label,
      'mode',case when s.enrollment_until > now() then 'ENROLLMENT' else 'EVENT' end,
      'enrollment_until',case when s.enrollment_until > now() then s.enrollment_until end,
      -- The live event of the station (one at most); activity_id/activity_title kept for older clients.
      'activity_id',a.id,'activity_title',a.title,
      'activity',case when a.id is null then null else jsonb_build_object('id',a.id,'title',a.title,
        'check_in_mode',a.check_in_mode,'organizer_is_me',a.organizer_id=auth.uid()) end,
      'last_scan',case when sc.station_id is null then null else jsonb_build_object(
        'card_uid',sc.card_uid,'scanned_at',sc.scanned_at,
        'already_linked',exists(select 1 from public.card_links l
          where l.card_hash=encode(extensions.digest(sc.card_uid,'sha256'),'hex'))) end
    ) order by s.label, s.id)
    from public.stations s
    left join public.station_activities sa on sa.station_id=s.id and private.station_event_live(sa.activity_id)
    left join public.activities a on a.id=sa.activity_id
    left join private.station_scans sc on sc.station_id=s.id
    where private.manages_station(s.id)),'[]'::jsonb));
end $$;

create or replace function public.set_station_mode(p_station_id uuid, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_until timestamptz;
begin
  -- Enrollment stays admin-only, even for a station owned by an organizer.
  -- Same error for a missing station and a station managed by someone else.
  if not (private.is_admin() and private.manages_station(p_station_id)) then
    raise exception 'station manager required' using errcode='42501';
  end if;
  if p_mode is null or p_mode not in ('EVENT','ENROLLMENT') then raise exception 'invalid station mode' using errcode='22023'; end if;
  update public.stations
    set enrollment_until=case when p_mode='ENROLLMENT' then now() + interval '15 minutes' else null end
    where id=p_station_id returning enrollment_until into v_until;
  delete from private.station_scans where station_id=p_station_id;
  return jsonb_build_object('station_id',p_station_id,'mode',p_mode,'enrollment_until',v_until);
end $$;

create or replace function public.available_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  -- Only the caller's own stations (the shared admin pool for an admin), with their live event if any.
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,'activity_id',a.id,
    'activity',case when a.id is null then null else jsonb_build_object('id',a.id,'title',a.title,
      'check_in_mode',a.check_in_mode,'mine',a.organizer_id=auth.uid()) end) order by s.label, s.id)
    from public.stations s
    left join public.station_activities sa on sa.station_id=s.id and private.station_event_live(sa.activity_id)
    left join public.activities a on a.id=sa.activity_id
    where private.manages_station(s.id)),'[]'::jsonb);
end $$;

create or replace function public.assign_station(p_station_id uuid, p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_previous uuid;
begin
  -- Lock order: station, then event (as hardware_check_in).
  perform 1 from public.stations where id=p_station_id and enabled for update;
  -- Same error for a missing station and a station owned by someone else.
  if not private.manages_station(p_station_id) then raise exception 'station unavailable' using errcode='P0002'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or auth.uid() is null or v_act.organizer_id <> auth.uid() then raise exception 'owner required' using errcode='42501'; end if;
  -- STANDARD: live until the later of its end and its check-in close; TEST: while ACTIVE.
  if not private.station_event_live(p_activity_id) then raise exception 'event not eligible'; end if;
  -- One event per station: the live event it carried before (if another one) leaves it.
  select activity_id into v_previous from public.station_activities
    where station_id=p_station_id and activity_id<>p_activity_id and private.station_event_live(activity_id);
  delete from public.station_activities where station_id=p_station_id and activity_id<>p_activity_id;
  -- Assigning the same event again is idempotent.
  insert into public.station_activities(station_id,activity_id,assigned_by) values(p_station_id,p_activity_id,auth.uid())
    on conflict do nothing;
  return jsonb_build_object('assigned',true,'station_id',p_station_id,'activity_id',p_activity_id,
    'previous_activity_id',v_previous);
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
declare v_station public.stations%rowtype; v_enrollment boolean; v_act public.activities%rowtype;
begin
  v_station := private.station_for_key(p_device_key);
  delete from private.station_scans where scanned_at < now() - interval '2 minutes';
  -- Scans to review of an event that is no longer live are dropped.
  delete from private.event_scan_queue q where not private.station_event_live(q.activity_id);
  v_enrollment := coalesce(v_station.enrollment_until > now(),false);
  -- The live event of the station: one at most (unique index on station_id).
  select a.* into v_act from public.station_activities sa join public.activities a on a.id=sa.activity_id
    where sa.station_id=v_station.id and private.station_event_live(sa.activity_id);
  -- A TEST event is always open; a STANDARD one within its window.
  return jsonb_build_object('station_id',v_station.id,'label',v_station.label,
    'activity_id',v_act.id,'title',v_act.title,
    'mode',case when v_enrollment then 'ENROLLMENT' else 'EVENT' end,
    'check_in_open',not v_enrollment and v_act.id is not null and (v_act.check_in_mode='TEST'
      or coalesce(now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at,false)));
end $$;

create or replace function public.hardware_check_in(p_activity_id uuid, p_device_key text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_station public.stations%rowtype; v_act public.activities%rowtype;
  v_hash text; v_user_id uuid; v_member boolean;
begin
  v_station := private.station_for_key(p_device_key);
  -- Lock and recheck the current assignment after waiting for any concurrent reassignment.
  select * into v_station from public.stations where id=v_station.id for update;
  -- The device sends the live event of the station; a removed, moved or finished one is stale.
  if not v_station.enabled or not exists(select 1 from public.station_activities
      where station_id=v_station.id and activity_id=p_activity_id and private.station_event_live(activity_id)) then
    raise exception 'stale assignment';
  end if;
  if v_station.device_secret_hash <> encode(extensions.digest(p_device_key,'sha256'),'hex') then raise exception 'device denied' using errcode='42501'; end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  if v_station.enrollment_until > now() then raise exception 'station in enrollment mode' using errcode='P0001'; end if;
  -- Lock order: station, then event (as assign_station and organizer actions).
  select * into v_act from public.activities where id=p_activity_id for update;
  -- Refusals are answers (HTTP 200) for the device, without any personal data.
  v_hash := encode(extensions.digest(upper(p_card_uid),'sha256'),'hex');
  select user_id into v_user_id from public.card_links where card_hash=v_hash;
  v_member := v_user_id is not null and exists(select 1 from public.participations
    where activity_id=p_activity_id and user_id=v_user_id and left_at is null);
  -- TEST accepts every card and records only an active participant; nothing is created.
  if v_act.check_in_mode='TEST' then
    if v_member then return private.record_arrival(p_activity_id,v_user_id,'RFID',v_station.id); end if;
    return jsonb_build_object('checked_in',true,'duplicate',false,'activity_id',p_activity_id);
  end if;
  if v_member then
    if not coalesce(now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at,false) then
      raise exception 'check-in window is closed';
    end if;
    return private.record_arrival(p_activity_id,v_user_id,'RFID',v_station.id);
  end if;
  -- Not an active participant: queued for the organizer's review, window open or not.
  -- The plain UID is kept only for an unknown card.
  insert into private.event_scan_queue as q (activity_id,card_hash,card_uid,user_id,station_id)
    values (p_activity_id, v_hash, case when v_user_id is null then upper(p_card_uid) end, v_user_id, v_station.id)
    on conflict (activity_id,card_hash) do update set last_scanned_at=now(), scan_count=q.scan_count+1,
      station_id=excluded.station_id, user_id=excluded.user_id, card_uid=excluded.card_uid;
  if v_user_id is null then return jsonb_build_object('checked_in',false,'reason','UNKNOWN_CARD'); end if;
  return jsonb_build_object('checked_in',false,'reason','NOT_REGISTERED');
end $$;

create or replace function public.enroll_card(p_user_id uuid, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  if not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  if upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  v_hash := encode(extensions.digest(upper(p_card_uid),'sha256'),'hex');
  insert into public.card_links(card_hash,user_id,enrolled_by) values(v_hash,p_user_id,auth.uid());
  -- The plain UID is no longer needed once the card is linked.
  delete from private.station_scans where card_uid=upper(p_card_uid);
  -- Scans of this card waiting for review now show its account, without the UID.
  update private.event_scan_queue set user_id=p_user_id, card_uid=null where card_hash=v_hash;
  return jsonb_build_object('enrolled',true,'user_id',p_user_id);
end $$;

-- Caller holds the event row lock and has checked that it organizes the event.
-- Same capacity rule and message as join_activity; registration_open is the organizer's call.
create or replace function private.organizer_add_member(p_activity_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype;
begin
  select * into v_act from public.activities where id=p_activity_id;
  if not exists(select 1 from public.participations where user_id=p_user_id and activity_id=p_activity_id and left_at is null) then
    if v_act.capacity is not null and (select count(*) from public.participations where activity_id=p_activity_id and left_at is null) >= v_act.capacity then
      raise exception 'activity is full';
    end if;
    -- A participant who left comes back; the arrival is confirmed by the next scan.
    insert into public.participations(user_id,activity_id) values(p_user_id,p_activity_id)
      on conflict (user_id,activity_id) do update set left_at=null;
  end if;
  delete from private.event_scan_queue where activity_id=p_activity_id and user_id=p_user_id;
  return jsonb_build_object('added',true,'activity_id',p_activity_id,'user_id',p_user_id);
end $$;

create or replace function public.activity_scan_queue(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_organizer(p_activity_id) then raise exception 'owner required' using errcode='42501'; end if;
  -- An event that is no longer live keeps no scans.
  if not private.station_event_live(p_activity_id) then
    delete from private.event_scan_queue where activity_id=p_activity_id;
    return '[]'::jsonb;
  end if;
  -- A card owner who became an active participant (by any path) has nothing left to review.
  delete from private.event_scan_queue q where q.activity_id=p_activity_id and q.user_id is not null
    and exists(select 1 from public.participations p
      where p.activity_id=q.activity_id and p.user_id=q.user_id and p.left_at is null);
  return coalesce((select jsonb_agg(jsonb_build_object('id',q.id,
      'kind',case when q.user_id is null then 'UNKNOWN_CARD' else 'NOT_REGISTERED' end,
      'card_uid',q.card_uid,'user_id',q.user_id,'username',u.username,'station_label',s.label,
      'first_scanned_at',q.first_scanned_at,'last_scanned_at',q.last_scanned_at,'scan_count',q.scan_count)
      order by q.last_scanned_at desc, q.id)
    from private.event_scan_queue q
    left join public.account_usernames u on u.user_id=q.user_id
    left join public.stations s on s.id=q.station_id
    where q.activity_id=p_activity_id),'[]'::jsonb);
end $$;

create or replace function public.organizer_scan_alerts() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  -- Same purge as activity_scan_queue, on the caller's events.
  delete from private.event_scan_queue q using public.activities a
    where a.id=q.activity_id and a.organizer_id=auth.uid()
      and (not private.station_event_live(a.id) or (q.user_id is not null and exists(select 1 from public.participations p
        where p.activity_id=q.activity_id and p.user_id=q.user_id and p.left_at is null)));
  return coalesce((select jsonb_agg(jsonb_build_object('activity_id',a.id,'title',a.title,
      'pending',x.pending,'last_scanned_at',x.last_scanned_at) order by x.last_scanned_at desc, a.id)
    from (select activity_id, count(*)::int as pending, max(last_scanned_at) as last_scanned_at
      from private.event_scan_queue group by activity_id) x
    join public.activities a on a.id=x.activity_id
    where a.organizer_id=auth.uid()),'[]'::jsonb);
end $$;

-- Adds the account of a scanned card (proof of a physical scan): no arbitrary account.
create or replace function public.add_scanned_participant(p_activity_id uuid, p_scan_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_scan private.event_scan_queue%rowtype;
begin
  if not private.is_organizer(p_activity_id) then raise exception 'owner required' using errcode='42501'; end if;
  -- Lock order: event, then the scan row.
  perform 1 from public.activities where id=p_activity_id for update;
  select * into v_scan from private.event_scan_queue where id=p_scan_id and activity_id=p_activity_id for update;
  if not found or v_scan.user_id is null then raise exception 'scan not found' using errcode='P0002'; end if;
  if not private.station_event_live(p_activity_id) then raise exception 'event not eligible'; end if;
  return private.organizer_add_member(p_activity_id,v_scan.user_id);
end $$;

-- Links an unknown card scanned at one of the caller's stations to an account that has no card yet.
create or replace function public.link_scanned_card(p_activity_id uuid, p_scan_id uuid, p_username text, p_register boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_scan private.event_scan_queue%rowtype; v_user_id uuid; v_name text := lower(btrim(coalesce(p_username,'')));
begin
  if not private.is_organizer(p_activity_id) then raise exception 'owner required' using errcode='42501'; end if;
  -- Lock order: event, then the scan row.
  perform 1 from public.activities where id=p_activity_id for update;
  select * into v_scan from private.event_scan_queue where id=p_scan_id and activity_id=p_activity_id for update;
  if not found then raise exception 'scan not found' using errcode='P0002'; end if;
  -- Same message for a missing station and a station owned by someone else.
  if not private.manages_station(v_scan.station_id) then raise exception 'station unavailable' using errcode='P0002'; end if;
  if not private.station_event_live(p_activity_id) then raise exception 'event not eligible'; end if;
  -- Linked in the meantime (for example by an admin): the row then carries its account.
  if v_scan.user_id is not null or exists(select 1 from public.card_links where card_hash=v_scan.card_hash) then
    raise exception 'card already linked' using errcode='23505';
  end if;
  -- Exact username only: no prefix search, so accounts cannot be enumerated.
  select user_id into v_user_id from public.account_usernames where username=v_name;
  if not found then raise exception 'username not found' using errcode='P0002'; end if;
  -- Two concurrent links to the same account must not both pass the check below.
  perform pg_advisory_xact_lock(hashtextextended('card_link:' || v_user_id::text, 0));
  -- card_links is global: an organizer only gives a first card; replacing one stays admin-only.
  if exists(select 1 from public.card_links where user_id=v_user_id) then
    raise exception 'user already has a card' using errcode='23505';
  end if;
  insert into public.card_links(card_hash,user_id,enrolled_by) values(v_scan.card_hash,v_user_id,auth.uid());
  -- The plain UID is no longer needed once the card is linked, in any queue.
  update private.event_scan_queue set user_id=v_user_id, card_uid=null where card_hash=v_scan.card_hash;
  delete from private.station_scans where card_uid=v_scan.card_uid;
  if coalesce(p_register,false) then perform private.organizer_add_member(p_activity_id,v_user_id); end if;
  return jsonb_build_object('linked',true,'user_id',v_user_id,'username',v_name,'registered',coalesce(p_register,false));
end $$;

-- Replaced functions keep their grants; the helpers stay private.
revoke all on function private.manages_station(uuid), private.organizer_add_member(uuid,uuid) from public, anon, authenticated;
-- The four organizer functions: authenticated only.
revoke all on function public.activity_scan_queue(uuid), public.organizer_scan_alerts(),
  public.add_scanned_participant(uuid,uuid), public.link_scanned_card(uuid,uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.activity_scan_queue(uuid), public.organizer_scan_alerts(),
  public.add_scanned_participant(uuid,uuid), public.link_scanned_card(uuid,uuid,text,boolean) to authenticated;

commit;
