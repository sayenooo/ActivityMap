-- ActivityMap Social 3.0: friendship requires an explicit acceptance.
-- A friend request can originate only from a verified shared activity chat.
-- No unrestricted member directory, email lookup or public social graph.
begin;

create table if not exists public.friend_connections (
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('PENDING','ACCEPTED','DECLINED','CANCELLED','REMOVED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_low,user_high),
  constraint ordered_friends check (user_low < user_high),
  constraint valid_friend_requester check (requester_id in (user_low,user_high))
);
create index if not exists friends_high_idx on public.friend_connections(user_high,status);
create index if not exists friends_low_idx on public.friend_connections(user_low,status);
alter table public.friend_connections enable row level security;
revoke all on public.friend_connections from public, anon, authenticated;

-- No direct SELECT/INSERT/UPDATE/DELETE for signed-in clients. All access
-- goes through audited commands that bind ownership to auth.uid().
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
revoke all on function public.friend_status(uuid) from public, anon, authenticated;
grant execute on function public.friend_status(uuid) to authenticated;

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
revoke all on function public.friend_command(text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.friend_command(text,uuid,uuid) to authenticated;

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
  join auth.users u on u.id=m.peer_id;
  return v_result;
end;
$$;
revoke all on function public.friend_overview()
 from public,anon,authenticated;
grant execute on function public.friend_overview() to authenticated;
commit;
