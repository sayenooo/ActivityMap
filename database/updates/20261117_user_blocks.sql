-- Social 7.0 Block & Safety. A block overrides friend/DM access from either side.
-- Group-chat access is intentionally unchanged. No destructive message deletion.
begin;
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id,blocked_id),
  constraint block_not_self check (blocker_id<>blocked_id)
);
create index if not exists user_blocks_target_idx on public.user_blocks(blocked_id,blocker_id);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from public,anon,authenticated;

-- Definer-only pair check. Never provides a public roster of who blocked whom.
create or replace function private.blocked_pair(p_peer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.user_blocks b
    where (b.blocker_id=(select auth.uid()) and b.blocked_id=p_peer)
       or (b.blocker_id=p_peer and b.blocked_id=(select auth.uid()))
  );
$$;
revoke all on function private.blocked_pair(uuid) from public,anon,authenticated;

create or replace function public.block_command(
  p_action text, p_peer uuid, p_activity_id uuid default null
) returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode='42501';
  end if;
  if p_peer is null or p_peer=v_actor then
    raise exception 'choose another member' using errcode='22023';
  end if;
  if p_action not in ('block','unblock') or p_action is null then
    raise exception 'unsupported block action' using errcode='22023';
  end if;

  if p_action='block' then
    -- Restrict blocking to known connections or verified participants in
    -- a chat the caller can currently read. No ID-based member lookup.
    if not exists (select 1 from public.friend_connections c
        where c.user_low=least(v_actor,p_peer) and c.user_high=greatest(v_actor,p_peer))
      and not exists (select 1 from public.user_blocks b
        where b.blocker_id=v_actor and b.blocked_id=p_peer)
      and (p_activity_id is null or not private.chat_readable(p_activity_id)
        or not exists (select 1 from public.activities a
          where a.id=p_activity_id and (
            a.organizer_id=p_peer or exists (
              select 1 from public.participations p
              where p.activity_id=a.id and p.user_id=p_peer and p.left_at is null
            )
          )
        )) then
      raise exception 'block a known friend or current activity member' using errcode='42501';
    end if;
    if (select count(*) from public.user_blocks where blocker_id=v_actor)>=200
       and not exists(select 1 from public.user_blocks where blocker_id=v_actor and blocked_id=p_peer) then
      raise exception 'block limit reached' using errcode='P0001';
    end if;
    insert into public.user_blocks(blocker_id,blocked_id)
      values(v_actor,p_peer) on conflict (blocker_id,blocked_id) do nothing;
    -- Block ends accepted friendship or any pending request. Unblocking
    -- never automatically restores consent or previous access.
    update public.friend_connections set status='REMOVED',updated_at=now()
      where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)
        and status in ('PENDING','ACCEPTED');
    return jsonb_build_object('status','blocked');
  else
    delete from public.user_blocks
      where blocker_id=v_actor and blocked_id=p_peer;
    return jsonb_build_object('status','none');
  end if;
end;
$$;
revoke all on function public.block_command(text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.block_command(text,uuid,uuid) to authenticated;

create or replace function public.block_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_actor uuid := (select auth.uid()); v_items jsonb;
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',b.blocked_id,
    'display_name',coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'),80),''),'ActivityMap member'),
    'blocked_at',b.created_at
  ) order by b.created_at desc),'[]'::jsonb)
  into v_items
  from (select blocked_id,created_at from public.user_blocks
    where blocker_id=v_actor order by created_at desc limit 100) b
  join auth.users u on u.id=b.blocked_id;
  return v_items;
end;
$$;
revoke all on function public.block_overview() from public,anon,authenticated;
grant execute on function public.block_overview() to authenticated;

-- Harden existing permissioned RPCs without changing their signatures.
create or replace function public.friend_status(p_peer uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_actor uuid := (select auth.uid()); v_record public.friend_connections%rowtype;
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode='42501';
  end if;
  if p_peer is null or p_peer=v_actor then
    return jsonb_build_object('status','none');
  end if;
  if exists (select 1 from public.user_blocks where blocker_id=v_actor and blocked_id=p_peer) then
    return jsonb_build_object('status','blocked');
  end if;
  if private.blocked_pair(p_peer) then
    return jsonb_build_object('status','none');
  end if;
  select * into v_record from public.friend_connections
   where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer);
  if not found then return jsonb_build_object('status','none'); end if;
  return jsonb_build_object('status',case
    when v_record.status='ACCEPTED' then 'friends'
    when v_record.status='PENDING' and v_record.requester_id=v_actor then 'outgoing'
    when v_record.status='PENDING' then 'incoming'
    else 'none' end);
end;
$$;
create or replace function public.friend_command(
  p_action text, p_peer uuid, p_activity_id uuid default null
) returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_existing public.friend_connections%rowtype;
  v_now timestamptz := now();
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode='42501';
  end if;
  if p_peer is null or p_peer=v_actor then
    raise exception 'choose another member' using errcode='22023';
  end if;
  if p_action not in ('send','accept','decline','cancel','remove') or p_action is null then
    raise exception 'unsupported friendship action' using errcode='22023';
  end if;

  if private.blocked_pair(p_peer) then
    raise exception 'interaction unavailable' using errcode='42501';
  end if;

  if p_action='send' then
    -- The requester must have access to this exact chat, and the recipient
    -- must be a current participant or organizer in that same activity.
    if p_activity_id is null or not private.chat_readable(p_activity_id)
       or not exists (
         select 1 from public.activities a
         where a.id=p_activity_id and (
           a.organizer_id=p_peer or exists (
             select 1 from public.participations p
             where p.activity_id=a.id and p.user_id=p_peer and p.left_at is null
           )
         )
       ) then
      raise exception 'request allowed only between current activity members'
        using errcode='42501';
    end if;
    insert into public.friend_connections(user_low,user_high,requester_id,status)
     values(least(v_actor,p_peer),greatest(v_actor,p_peer),v_actor,'PENDING')
     on conflict (user_low,user_high) do nothing;
  end if;

  select * into v_existing from public.friend_connections
    where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)
    for update;
  if not found then
    raise exception 'friend request not found' using errcode='P0002';
  end if;

  if p_action='send' then
    if v_existing.status in ('DECLINED','CANCELLED','REMOVED') then
      if v_existing.updated_at > v_now - interval '24 hours' then
        raise exception 'try sending again later' using errcode='P0001';
      end if;
      update public.friend_connections set status='PENDING',
        requester_id=v_actor, created_at=v_now, updated_at=v_now
        where user_low=v_existing.user_low and user_high=v_existing.user_high;
    end if;
    -- Existing incoming request is deliberately NOT accepted automatically.
  elsif p_action='accept' then
    if v_existing.status <> 'PENDING' or v_existing.requester_id=v_actor then
      raise exception 'only recipient may accept a pending request' using errcode='42501';
    end if;
    update public.friend_connections set status='ACCEPTED',updated_at=v_now
      where user_low=v_existing.user_low and user_high=v_existing.user_high;
  elsif p_action='decline' then
    if v_existing.status <> 'PENDING' or v_existing.requester_id=v_actor then
      raise exception 'only recipient may decline a pending request' using errcode='42501';
    end if;
    update public.friend_connections set status='DECLINED',updated_at=v_now
      where user_low=v_existing.user_low and user_high=v_existing.user_high;
  elsif p_action='cancel' then
    if v_existing.status <> 'PENDING' or v_existing.requester_id<>v_actor then
      raise exception 'only requester may cancel a pending request' using errcode='42501';
    end if;
    update public.friend_connections set status='CANCELLED',updated_at=v_now
      where user_low=v_existing.user_low and user_high=v_existing.user_high;
  elsif p_action='remove' then
    if v_existing.status <> 'ACCEPTED' then
      raise exception 'these users are not friends' using errcode='42501';
    end if;
    update public.friend_connections set status='REMOVED',updated_at=v_now
      where user_low=v_existing.user_low and user_high=v_existing.user_high;
  end if;
  return public.friend_status(p_peer);
end;
$$;
create or replace function public.friend_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_actor uuid := (select auth.uid()); v_result jsonb;
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', m.peer_id,
    'display_name', coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'),80),''),'ActivityMap member'),
    'status', m.presentation,
    'updated_at', m.updated_at
  ) order by m.updated_at desc), '[]'::jsonb)
  into v_result
  from (
    select case when c.user_low=v_actor then c.user_high else c.user_low end as peer_id,
      c.updated_at,
      case when c.status='ACCEPTED' then 'friends'
        when c.requester_id=v_actor then 'outgoing'
        else 'incoming' end as presentation
    from public.friend_connections c
    where (c.user_low=v_actor or c.user_high=v_actor)
      and c.status in ('PENDING','ACCEPTED')
    order by c.updated_at desc limit 100
  ) m
  join auth.users u on u.id=m.peer_id
  where not private.blocked_pair(m.peer_id);
  return v_result;
end;
$$;
create or replace function private.dm_friend_access(p_peer uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select auth.uid()) is not null and p_peer is not null
    and (select auth.uid()) <> p_peer
    and exists (
      select 1 from public.friend_connections c
      where c.user_low=least((select auth.uid()),p_peer)
        and c.user_high=greatest((select auth.uid()),p_peer)
        and c.status='ACCEPTED'
    ) and not private.blocked_pair(p_peer);
$$;
create or replace function public.dm_inbox()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_self uuid := (select auth.uid()); v_rows jsonb;
begin
  if v_self is null then raise exception 'sign in required' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',v.peer,
    'display_name',coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'),80),''),'ActivityMap member'),
    'last_message',left(latest.body,140),
    'last_sent_at',latest.sent_at,
    'unread_count',coalesce(unread.total,0)
  ) order by latest.sent_at desc),'[]'::jsonb)
  into v_rows from (
    select case when c.user_low=v_self then c.user_high else c.user_low end as peer,
      c.user_low,c.user_high
    from public.friend_connections c
    where (c.user_low=v_self or c.user_high=v_self) and c.status='ACCEPTED'
      and not private.blocked_pair(case when c.user_low=v_self then c.user_high else c.user_low end)
  ) v
  join auth.users u on u.id=v.peer
  join lateral (
    select m.body,m.sent_at from public.direct_messages m
    where m.user_low=v.user_low and m.user_high=v.user_high
    order by m.sent_at desc,m.id desc limit 1
  ) latest on true
  left join lateral (
    select count(*)::integer as total from public.direct_messages m
    where m.user_low=v.user_low and m.user_high=v.user_high
      and m.sender_id=v.peer and m.read_at is null
  ) unread on true;
  return v_rows;
end;
$$;
commit;
