-- Social 4.0 Direct Messages: separate from expiring group chats.
-- Content is accessible only to the two users WHILE friendship is accepted.
begin;
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  sent_at timestamptz not null default now(),
  read_at timestamptz,
  constraint dm_pair_order check (user_low < user_high),
  constraint dm_sender_in_pair check (sender_id in (user_low,user_high)),
  constraint dm_body_bounds check (char_length(btrim(body)) between 1 and 2000)
);
create index if not exists dm_pair_latest_idx
  on public.direct_messages(user_low,user_high,sent_at desc,id desc);
create index if not exists dm_unread_idx on public.direct_messages(user_low,user_high,sender_id)
  where read_at is null;
alter table public.direct_messages enable row level security;
revoke all on public.direct_messages from public,anon,authenticated;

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
    );
$$;
revoke all on function private.dm_friend_access(uuid) from public,anon,authenticated;
grant execute on function private.dm_friend_access(uuid) to authenticated;

create or replace function public.dm_send(p_peer uuid,p_body text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare v_self uuid := (select auth.uid()); v_message public.direct_messages%rowtype; v_content text := btrim(p_body);
begin
  if not private.dm_friend_access(p_peer) then
    raise exception 'direct messages are available only between friends' using errcode='42501';
  end if;
  if v_content is null or char_length(v_content) < 1 or char_length(v_content) > 2000 then
    raise exception 'message must contain 1-2000 characters' using errcode='22023';
  end if;
  -- Avoid accidental rapid duplicates and unbounded message floods.
  if exists (
    select 1 from public.direct_messages m
    where m.user_low=least(v_self,p_peer) and m.user_high=greatest(v_self,p_peer)
      and m.sender_id=v_self and m.sent_at > now()-interval '1 second'
  ) or (
    select count(*) from public.direct_messages m
    where m.sender_id=v_self and m.sent_at > now()-interval '1 minute'
  ) >= 30 then
    raise exception 'please wait before sending another message' using errcode='P0001';
  end if;
  insert into public.direct_messages(user_low,user_high,sender_id,body)
  values(least(v_self,p_peer),greatest(v_self,p_peer),v_self,v_content)
  returning * into v_message;
  return jsonb_build_object('id',v_message.id,'sender_id',v_message.sender_id,
    'content',v_message.body,'sent_at',v_message.sent_at,'read_at',v_message.read_at);
end;
$$;
revoke all on function public.dm_send(uuid,text) from public,anon,authenticated;
grant execute on function public.dm_send(uuid,text) to authenticated;

create or replace function public.dm_thread(p_peer uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_self uuid := (select auth.uid()); v_rows jsonb;
begin
  if not private.dm_friend_access(p_peer) then
    raise exception 'direct messages are available only between friends' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',m.id,'sender_id',m.sender_id,'content',m.body,
    'sent_at',m.sent_at,'read_at',m.read_at
  ) order by m.sent_at,m.id),'[]'::jsonb)
  into v_rows
  from (select id,sender_id,body,sent_at,read_at from public.direct_messages
    where user_low=least(v_self,p_peer) and user_high=greatest(v_self,p_peer)
    order by sent_at desc,id desc limit 100) m;
  return v_rows;
end;
$$;
revoke all on function public.dm_thread(uuid) from public,anon,authenticated;
grant execute on function public.dm_thread(uuid) to authenticated;

create or replace function public.dm_mark_read(p_peer uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare v_self uuid := (select auth.uid()); v_count integer;
begin
  if not private.dm_friend_access(p_peer) then
    raise exception 'direct messages are available only between friends' using errcode='42501';
  end if;
  update public.direct_messages set read_at=now()
    where user_low=least(v_self,p_peer) and user_high=greatest(v_self,p_peer)
      and sender_id=p_peer and read_at is null;
  get diagnostics v_count = row_count;
  return jsonb_build_object('updated',v_count);
end;
$$;
revoke all on function public.dm_mark_read(uuid) from public,anon,authenticated;
grant execute on function public.dm_mark_read(uuid) to authenticated;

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
revoke all on function public.dm_inbox() from public,anon,authenticated;
grant execute on function public.dm_inbox() to authenticated;
commit;
