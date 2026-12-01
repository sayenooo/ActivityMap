-- REVIEW CANDIDATE ONLY, not a deployment migration.
-- Proposal sections 4–6. Apply to isolated fixture after schema reconciliation.
begin;
alter table public.card_links
  add column link_id uuid not null default gen_random_uuid() unique,
  add column revoked_at timestamptz,
  add column revoked_by uuid references auth.users(id),
  add constraint card_revocation_pair_v303 check ((revoked_at is null)=(revoked_by is null));
-- Fail closed if historical duplicate user mappings exist. Do not silently revoke data.
create unique index card_one_active_user_v303 on public.card_links(user_id) where revoked_at is null;
alter table public.stations add column last_seen timestamptz;
alter table public.card_links enable row level security;
revoke all on public.card_links from public,anon,authenticated;

create or replace function public.enroll_card(p_user_id uuid,p_card_uid text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_link uuid;
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'administrator required' using errcode='42501';
  end if;
  if p_user_id is null or p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then
    raise exception 'invalid card enrollment' using errcode='22023';
  end if;
  -- Only supervised administrators can enroll/reassign previously revoked tags.
  -- New link_id prevents an old unlink request affecting a replacement mapping.
  insert into public.card_links as c(card_hash,user_id,enrolled_by)
    values(encode(extensions.digest(upper(p_card_uid),'sha256'),'hex'),p_user_id,auth.uid())
    on conflict(card_hash) do update set
      user_id=excluded.user_id,enrolled_by=excluded.enrolled_by,
      created_at=clock_timestamp(),link_id=gen_random_uuid(),revoked_at=null,revoked_by=null
      where c.revoked_at is not null
    returning link_id into v_link;
  if not found then raise exception 'card already linked' using errcode='23505'; end if;
  return jsonb_build_object('enrolled',true,'user_id',p_user_id,'link_id',v_link);
end $$;

create or replace function public.my_card_v303() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_link uuid; v_created timestamptz;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select link_id,created_at into v_link,v_created from public.card_links
    where user_id=auth.uid() and revoked_at is null;
  return jsonb_build_object('linked',v_link is not null,'link_id',v_link,'linked_at',v_created);
end $$;

create or replace function public.revoke_card_v303(p_user_id uuid,p_link_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_actor uuid:=auth.uid();
begin
  if v_actor is null or (v_actor is distinct from p_user_id and not private.is_admin()) then
    raise exception 'card owner or administrator required' using errcode='42501';
  end if;
  if p_user_id is null or p_link_id is null then raise exception 'invalid card link' using errcode='22023'; end if;
  update public.card_links set revoked_at=clock_timestamp(),revoked_by=v_actor
    where user_id=p_user_id and link_id=p_link_id and revoked_at is null;
  if not found then raise exception 'card link no longer active' using errcode='P0002'; end if;
  return jsonb_build_object('revoked',true);
end $$;

-- Supervised admin lookup returns no UID/hash, only the current binding ID.
create or replace function public.admin_card_v303(p_user_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_link uuid; v_created timestamptz;
begin
  if auth.uid() is null or not private.is_admin() then raise exception 'administrator required' using errcode='42501'; end if;
  select link_id,created_at into v_link,v_created from public.card_links
    where user_id=p_user_id and revoked_at is null;
  return jsonb_build_object('linked',v_link is not null,'link_id',v_link,'linked_at',v_created);
end $$;

create or replace function public.hardware_check_in(p_activity_id uuid, p_device_key text, p_card_uid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_user_id uuid;
begin
  v_station := private.station_for_key(p_device_key);
  -- Lock and recheck the current assignment after waiting for any concurrent reassignment.
  select * into v_station from public.stations where id=v_station.id for update;
  if not found or v_station.enabled is distinct from true or p_device_key is null or
     v_station.device_secret_hash is distinct from encode(extensions.digest(p_device_key,'sha256'),'hex') then
    raise exception 'device denied' using errcode='42501';
  end if;
  if p_activity_id is null or v_station.activity_id is distinct from p_activity_id then raise exception 'stale assignment'; end if;
  if p_card_uid is null or upper(p_card_uid) !~ '^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$' then raise exception 'invalid UID' using errcode='22023'; end if;
  perform 1 from public.activities where id=p_activity_id for update;
  select user_id into v_user_id from public.card_links where card_hash=encode(extensions.digest(upper(p_card_uid),'sha256'),'hex') and revoked_at is null for share;
  if not found then raise exception 'unknown card'; end if;
  update public.stations set last_seen=clock_timestamp() where id=v_station.id;
  return private.record_arrival(p_activity_id,v_user_id,'RFID',v_station.id);
end $$;

create or replace function public.hardware_assignment(p_device_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_station public.stations%rowtype; v_act public.activities%rowtype;
begin
  v_station := private.station_for_key(p_device_key);
  select * into v_station from public.stations where id=v_station.id for update;
  if not found or not v_station.enabled or
      v_station.device_secret_hash is distinct from encode(extensions.digest(p_device_key,'sha256'),'hex') then
    raise exception 'device denied' using errcode='42501';
  end if;
  update public.stations set last_seen=clock_timestamp() where id=v_station.id;
  select * into v_act from public.activities where id=v_station.activity_id;
  return jsonb_build_object('station_id',v_station.id,'label',v_station.label,'activity_id',v_act.id,'title',v_act.title,
    'check_in_open',coalesce(v_act.hidden_at is null and v_act.status='ACTIVE' and v_act.attendance_enabled
       and now() >= v_act.check_in_opens_at and now() < v_act.check_in_closes_at and now() < v_act.end_at
       and now() >= v_act.start_at - interval '15 minutes'
       and now() < v_act.start_at + interval '30 minutes',false));
end $$;

create or replace function public.available_stations() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'label',s.label,'activity_id',s.activity_id,'last_seen',s.last_seen,
    'connection_status',case when s.last_seen is null then 'UNKNOWN' when s.last_seen >= now()-interval '30 seconds' then 'RECENTLY_SEEN' else 'STALE' end,
    'available',a.id is null or a.status <> 'ACTIVE' or a.end_at <= now() or a.hidden_at is not null))
    from public.stations s left join public.activities a on a.id=s.activity_id where s.enabled),'[]'::jsonb);
end $$;

revoke execute on function public.enroll_card(uuid,text),public.my_card_v303(),
  public.revoke_card_v303(uuid,uuid),public.admin_card_v303(uuid)
  from public,anon,authenticated;
grant execute on function public.enroll_card(uuid,text),public.my_card_v303(),
  public.revoke_card_v303(uuid,uuid),public.admin_card_v303(uuid) to authenticated;
-- v319: explicitly preserve baseline grants, including on a fresh fixture.
revoke execute on function public.hardware_assignment(text),public.hardware_check_in(uuid,text,text),
  public.available_stations() from public,anon,authenticated;
grant execute on function public.hardware_assignment(text),public.hardware_check_in(uuid,text,text) to anon;
grant execute on function public.available_stations() to authenticated;
commit;
