-- Chat 10.0: unblock friend request recovery and organizer pinned messages.
-- REMOVED represents mutual friendship removal or a safety block, not a rejection.
-- Re-requesting still requires a currently shared activity and absence of either-side block.
begin;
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
      if v_existing.status in ('DECLINED','CANCELLED')
         and v_existing.updated_at > v_now - interval '24 hours' then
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
-- Reaffirm private-scoped execution after replacing a definer function.
revoke all on function public.friend_command(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.friend_command(text,uuid,uuid) to authenticated;

alter table public.chats
  add column if not exists pinned_message_id uuid references public.messages(id) on delete set null;

create or replace function public.chat_pin_message(p_activity_id uuid,p_message_id uuid default null)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_chat_id uuid;
begin
 if v_actor is null or p_activity_id is null or not private.chat_readable(p_activity_id)
    or not exists(select 1 from public.activities a where a.id=p_activity_id
      and a.organizer_id=v_actor and a.hidden_at is null) then
   raise exception 'only this activity organizer may pin messages' using errcode='42501';
 end if;
 select id into v_chat_id from public.chats where activity_id=p_activity_id for update;
 if v_chat_id is null then raise exception 'chat unavailable' using errcode='42501'; end if;
 if p_message_id is not null and not exists(
   select 1 from public.messages m where m.id=p_message_id and m.chat_id=v_chat_id
 ) then raise exception 'message does not belong to this chat' using errcode='42501'; end if;
 update public.chats set pinned_message_id=p_message_id where id=v_chat_id;
 return jsonb_build_object('message_id',p_message_id);
end;
$$;
revoke all on function public.chat_pin_message(uuid,uuid) from public,anon,authenticated;
grant execute on function public.chat_pin_message(uuid,uuid) to authenticated;
commit;
