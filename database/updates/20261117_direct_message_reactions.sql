-- DM v17.0: private message reactions. No direct client table access.
-- All reads and writes go through JWT-scoped functions enforcing friendship,
-- block rules and same-thread message ownership.
begin;
create table if not exists public.dm_message_reactions (
  message_id uuid not null references public.direct_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','👍','🔥','😮','😢')),
  created_at timestamptz not null default now(),
  primary key (message_id,user_id,emoji)
);
create index if not exists dm_message_reactions_actor_idx
  on public.dm_message_reactions(user_id);
alter table public.dm_message_reactions enable row level security;
revoke all on public.dm_message_reactions from public,anon,authenticated;

create or replace function public.dm_toggle_reaction(
 p_peer uuid,p_message_id uuid,p_emoji text
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare
 v_self uuid := (select auth.uid());
 v_target public.direct_messages%rowtype;
 v_exists boolean;
 v_summary jsonb;
begin
 if v_self is null or not private.dm_friend_access(p_peer) then
  raise exception 'direct messages require an active friendship' using errcode='42501';
 end if;
 if p_emoji is null or p_emoji not in ('❤️','😂','👍','🔥','😮','😢') then
  raise exception 'Unsupported reaction' using errcode='22023';
 end if;
 select * into v_target from public.direct_messages
 where id=p_message_id and user_low=least(v_self,p_peer)
   and user_high=greatest(v_self,p_peer) and deleted_at is null
 for update;
 if not found then
  raise exception 'Message unavailable in this conversation' using errcode='42501';
 end if;

 select exists(
  select 1 from public.dm_message_reactions
  where message_id=p_message_id and user_id=v_self and emoji=p_emoji
 ) into v_exists;
 if v_exists then
  delete from public.dm_message_reactions
  where message_id=p_message_id and user_id=v_self and emoji=p_emoji;
 else
  insert into public.dm_message_reactions(message_id,user_id,emoji)
   values(p_message_id,v_self,p_emoji);
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
   'emoji',s.emoji,'count',s.count,'mine',s.mine) order by s.emoji
 ),'[]'::jsonb) into v_summary
 from (
  select r.emoji,count(*)::integer as count,bool_or(r.user_id=v_self) as mine
  from public.dm_message_reactions r where r.message_id=p_message_id
  group by r.emoji
 ) s;
 return jsonb_build_object('message_id',p_message_id,'reactions',v_summary);
end;
$$;

-- Keep the existing DM thread sort, limit, access check and reply reference.
-- Expose only aggregate reaction counts and the caller's own selection.
create or replace function public.dm_thread(p_peer uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_rows jsonb;
begin
 if not private.dm_friend_access(p_peer) then
  raise exception 'direct messages require active friendship' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',m.id,'sender_id',m.sender_id,'content',m.body,
   'sent_at',m.sent_at,'read_at',m.read_at,
   'edited_at',m.edited_at,'deleted_at',m.deleted_at,
   'reply_to_id',m.reply_to_id,
   'reactions',case when m.deleted_at is null then
      coalesce((
       select jsonb_agg(jsonb_build_object(
        'emoji',summary.emoji,'count',summary.count,'mine',summary.mine
       ) order by summary.emoji)
       from (select r.emoji,count(*)::integer as count,
          bool_or(r.user_id=v_actor) as mine
          from public.dm_message_reactions r
          where r.message_id=m.id group by r.emoji) summary
      ),'[]'::jsonb) else '[]'::jsonb end
 ) order by m.sent_at,m.id),'[]'::jsonb) into v_rows
 from (select id,sender_id,body,sent_at,read_at,edited_at,deleted_at,reply_to_id
   from public.direct_messages
   where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)
   order by sent_at desc,id desc limit 100) m;
 return v_rows;
end;
$$;
revoke all on function public.dm_toggle_reaction(uuid,uuid,text)
  from public,anon,authenticated;
grant execute on function public.dm_toggle_reaction(uuid,uuid,text)
  to authenticated;
commit;
