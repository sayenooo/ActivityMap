-- REVIEW CANDIDATE ONLY: not an applied Supabase migration.
-- Proposal 15 Oct 2026, sections 4 and 6. Compare live RPC definitions,
-- grants, dependent policies, and mobile behavior before deployment.
begin;

create or replace function public.join_activity(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  select * into v_act from public.activities where id=p_activity_id for update;
  if not found or v_act.hidden_at is not null or v_act.status <> 'ACTIVE' or v_act.start_at <= clock_timestamp() or v_act.end_at <= clock_timestamp() or not v_act.registration_open then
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

create or replace function public.leave_activity(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode='42501'; end if;
  perform 1 from public.activities where id=p_activity_id for update;
  if not found or not exists (select 1 from public.activities a where a.id=p_activity_id
    and a.status='ACTIVE' and a.hidden_at is null and a.start_at > clock_timestamp()) then
    raise exception 'leaving is closed';
  end if;
  update public.participations set left_at=now() where activity_id=p_activity_id and user_id=auth.uid() and left_at is null;
  if not found then raise exception 'not joined' using errcode='P0002'; end if;
  return jsonb_build_object('left',true);
end $$;

create or replace function private.chat_readable(p_activity_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.activities a
    where a.id=p_activity_id and a.hidden_at is null and a.status='ACTIVE'
      and a.end_at > now() and auth.uid() is not null
      and (private.is_member(a.id) or a.organizer_id=auth.uid())
  )
$$;

create or replace function public.chat_access(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_act public.activities%rowtype; v_chat_id uuid;
begin
  -- Serialize access metadata with terminal state changes and membership changes.
  select * into v_act from public.activities where id=p_activity_id for share;
  if not found or auth.uid() is null or v_act.hidden_at is not null
     or v_act.status is distinct from 'ACTIVE' or v_act.end_at <= clock_timestamp()
     or not (v_act.organizer_id=auth.uid() or private.is_member(p_activity_id)) then
    raise exception 'chat unavailable' using errcode='42501';
  end if;
  select id into v_chat_id from public.chats where activity_id=p_activity_id;
  if not found then raise exception 'chat unavailable' using errcode='42501'; end if;
  return jsonb_build_object('chat_id',v_chat_id,'status','ACTIVE',
    'closes_at',v_act.end_at,'notice',null);
end $$;

revoke execute on function public.join_activity(uuid), public.leave_activity(uuid),
  public.chat_access(uuid) from public, anon;
grant execute on function public.join_activity(uuid), public.leave_activity(uuid),
  public.chat_access(uuid) to authenticated;
commit;
