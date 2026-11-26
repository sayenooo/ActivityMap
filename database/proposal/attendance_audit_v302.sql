-- REVIEW CANDIDATE ONLY. Do not apply to shared staging before inspecting actual
-- ActivityMap schema, RPCs, grants, dependencies and testing on an isolated database.
-- Proposal §§4–7: one effective attendance result, manual correction with reason,
-- actor and history. Existing rows are preserved; no historical audit fabricated.
begin;
alter table public.participations
  add column attendance_revision bigint not null default 0 check(attendance_revision>=0),
  add column attendance_updated_at timestamptz;

create table private.attendance_audit_v302 (
  id bigint generated always as identity primary key,
  activity_id uuid not null,
  user_id uuid not null,
  revision bigint not null check(revision>0),
  actor_id uuid,
  action text not null check(action in ('ARRIVAL','CORRECTION')),
  reason text,
  previous_status text not null check(previous_status in ('JOINED','CHECKED_IN')),
  new_status text not null check(new_status in ('JOINED','CHECKED_IN')),
  previous_checked_in_at timestamptz,
  new_checked_in_at timestamptz,
  method text not null check(method in ('RFID','MANUAL')),
  station_id uuid,
  recorded_at timestamptz not null default clock_timestamp(),
  unique(activity_id,user_id,revision),
  check(action<>'CORRECTION' or (actor_id is not null and reason is not null
    and char_length(btrim(reason)) between 1 and 500)),
  check(action<>'ARRIVAL' or method<>'MANUAL' or actor_id is not null)
);
alter table private.attendance_audit_v302 enable row level security;
revoke all on private.attendance_audit_v302 from public, anon, authenticated;
revoke all on sequence private.attendance_audit_v302_id_seq from public, anon, authenticated;

create or replace function private.record_arrival(p_activity_id uuid, p_user_id uuid, p_method text, p_station_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_p public.participations%rowtype; v_duplicate boolean;
  v_now timestamptz;
begin
  -- v319: lock activity before participation, as in correction/manual check-in.
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or v_act.hidden_at is not null or v_act.status is distinct from 'ACTIVE'
     or v_act.attendance_enabled is distinct from true or v_act.start_at is null or v_act.end_at is null
     or v_act.check_in_opens_at is null or v_act.check_in_closes_at is null then
    raise exception 'check-in window is closed';
  end if;
  select * into v_p from public.participations where activity_id=p_activity_id and user_id=p_user_id for update;
  if not found or v_p.left_at is not null then raise exception 'active membership required'; end if;
  v_now := clock_timestamp();
  if v_now < v_act.check_in_opens_at or v_now >= v_act.check_in_closes_at or v_now >= v_act.end_at
     or v_now < v_act.start_at - interval '15 minutes'
     or v_now >= v_act.start_at + interval '30 minutes' then
    raise exception 'check-in window is closed';
  end if;
  v_duplicate := v_p.attendance_status='CHECKED_IN';
  if not v_duplicate then
    update public.participations set attendance_status='CHECKED_IN',checked_in_at=v_now,check_in_method=p_method,
      station_id=p_station_id,confirmed_by=case when p_method='MANUAL' then auth.uid() else null end,
      attendance_revision=attendance_revision+1, attendance_updated_at=v_now
      where activity_id=p_activity_id and user_id=p_user_id returning * into v_p;
    insert into private.attendance_audit_v302(activity_id,user_id,revision,actor_id,action,reason,previous_status,new_status,previous_checked_in_at,new_checked_in_at,method,station_id)
    values(p_activity_id,p_user_id,v_p.attendance_revision,
      case when p_method='MANUAL' then auth.uid() else null end,'ARRIVAL',
      null,'JOINED','CHECKED_IN',null,v_p.checked_in_at,p_method,p_station_id);
  end if;
  return jsonb_build_object('checked_in',true,'duplicate',v_duplicate,'activity_id',p_activity_id,
    'attendance_status',v_p.attendance_status,'checked_in_at',v_p.checked_in_at,'method',v_p.check_in_method);
end $$;

-- Correction does not change membership. Resetting a mistaken arrival is
-- permitted after completion/cancellation; a NEW arrival is only permitted
-- within the ordinary valid arrival window. No automatic absence penalty.
-- Revision precondition prevents stale/retried corrections overwriting newer scans.
create or replace function public.correct_attendance_v302(
  p_activity_id uuid,p_user_id uuid,p_expected_revision bigint,
  p_new_status text,p_reason text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_act public.activities%rowtype;
  v_old public.participations%rowtype;
  v_new public.participations%rowtype;
  v_actor uuid := auth.uid();
  v_now timestamptz;
  v_reason text := btrim(p_reason);
begin
  if v_actor is null then raise exception 'owner required' using errcode='42501'; end if;
  if p_expected_revision is null or p_expected_revision<0 or
     p_new_status is null or p_new_status not in ('JOINED','CHECKED_IN') or
     v_reason is null or char_length(v_reason) not between 1 and 500 or
     v_reason ~ '^[[:space:]]*$' or v_reason ~ '[[:cntrl:]]' then
    raise exception 'invalid correction' using errcode='22023';
  end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or v_act.organizer_id is distinct from v_actor or v_act.hidden_at is not null then
    raise exception 'owner required' using errcode='42501';
  end if;
  select * into v_old from public.participations
    where activity_id=p_activity_id and user_id=p_user_id for update;
  if not found or v_old.left_at is not null then raise exception 'active membership required'; end if;
  if v_old.attendance_revision<>p_expected_revision then raise exception 'stale attendance revision'; end if;
  if v_old.attendance_status=p_new_status then raise exception 'no attendance change'; end if;
  v_now:=clock_timestamp();
  if p_new_status='CHECKED_IN' and (
    v_act.status<>'ACTIVE' or not v_act.attendance_enabled or
    v_act.check_in_opens_at is null or v_act.check_in_closes_at is null or
    v_now<v_act.check_in_opens_at or v_now>=v_act.check_in_closes_at or
    v_now>=v_act.end_at or v_now<v_act.start_at-interval '15 minutes' or
    v_now>=v_act.start_at+interval '30 minutes') then
    raise exception 'check-in window is closed';
  end if;
  update public.participations set
    attendance_status=p_new_status,
    checked_in_at=case when p_new_status='CHECKED_IN' then v_now else null end,
    check_in_method=case when p_new_status='CHECKED_IN' then 'MANUAL' else null end,
    station_id=null,
    confirmed_by=case when p_new_status='CHECKED_IN' then v_actor else null end,
    attendance_revision=v_old.attendance_revision+1,
    attendance_updated_at=v_now
  where activity_id=p_activity_id and user_id=p_user_id returning * into v_new;
  insert into private.attendance_audit_v302(activity_id,user_id,revision,actor_id,action,reason,
    previous_status,new_status,previous_checked_in_at,new_checked_in_at,method,station_id)
  values(p_activity_id,p_user_id,v_new.attendance_revision,v_actor,'CORRECTION',v_reason,
    v_old.attendance_status,v_new.attendance_status,v_old.checked_in_at,v_new.checked_in_at,'MANUAL',null);
  return jsonb_build_object('activity_id',p_activity_id,'user_id',p_user_id,
    'attendance_status',v_new.attendance_status,'checked_in_at',v_new.checked_in_at,
    'attendance_revision',v_new.attendance_revision,'attendance_updated_at',v_new.attendance_updated_at);
end $$;

-- History is accessible only through an event-owner checked RPC, paged by revision.
create or replace function public.attendance_history_v302(
  p_activity_id uuid,p_user_id uuid,p_before_revision bigint default null
) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.is_organizer(p_activity_id) then
    raise exception 'owner required' using errcode='42501';
  end if;
  if p_before_revision is not null and p_before_revision<1 then
    raise exception 'invalid revision' using errcode='22023';
  end if;
  return coalesce((select jsonb_agg(to_jsonb(a) order by a.revision desc) from (
    select revision,actor_id,action,reason,previous_status,new_status,
      previous_checked_in_at,new_checked_in_at,method,station_id,recorded_at
    from private.attendance_audit_v302
    where activity_id=p_activity_id and user_id=p_user_id
      and (p_before_revision is null or revision<p_before_revision)
    order by revision desc limit 100
  ) a),'[]'::jsonb);
end $$;

revoke execute on function private.record_arrival(uuid,uuid,text,uuid) from public,anon,authenticated;
revoke execute on function public.correct_attendance_v302(uuid,uuid,bigint,text,text),
  public.attendance_history_v302(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.correct_attendance_v302(uuid,uuid,bigint,text,text),
  public.attendance_history_v302(uuid,uuid,bigint) to authenticated;
commit;
