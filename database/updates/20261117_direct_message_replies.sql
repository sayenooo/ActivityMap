-- DM Reply v16.0. Existing text-only private messages remain untouched.
-- An authenticated caller can only reply to a visible, non-deleted message
-- in their own currently accepted and unblocked friendship conversation.
begin;
alter table public.direct_messages add column if not exists reply_to_id uuid
  references public.direct_messages(id) on delete set null;
create index if not exists direct_messages_reply_ref_idx
  on public.direct_messages(reply_to_id) where reply_to_id is not null;

create or replace function public.dm_send_reply(
 p_peer uuid,p_body text,p_reply_to_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare
 v_self uuid := (select auth.uid());
 v_text text := btrim(p_body);
 v_message public.direct_messages%rowtype;
begin
 if v_self is null or not private.dm_friend_access(p_peer) then
   raise exception 'direct messages require an active friendship' using errcode='42501';
 end if;
 if v_text is null or char_length(v_text) not between 1 and 2000 then
   raise exception 'message must contain 1-2000 characters' using errcode='22023';
 end if;
 if p_reply_to_id is null or not exists(
   select 1 from public.direct_messages m
   where m.id=p_reply_to_id
     and m.user_low=least(v_self,p_peer) and m.user_high=greatest(v_self,p_peer)
     and m.deleted_at is null
 ) then
   raise exception 'reply target is not available in this conversation' using errcode='22023';
 end if;
 -- Preserve the existing DM send rate limits and sender identity behavior.
 if exists (
   select 1 from public.direct_messages m
   where m.user_low=least(v_self,p_peer) and m.user_high=greatest(v_self,p_peer)
     and m.sender_id=v_self and m.sent_at>now()-interval '1 second'
 ) or (
   select count(*) from public.direct_messages m
   where m.sender_id=v_self and m.sent_at>now()-interval '1 minute'
 )>=30 then
   raise exception 'please wait before sending another message' using errcode='P0001';
 end if;
 insert into public.direct_messages
   (user_low,user_high,sender_id,body,reply_to_id)
 values (least(v_self,p_peer),greatest(v_self,p_peer),v_self,v_text,p_reply_to_id)
 returning * into v_message;
 return jsonb_build_object('id',v_message.id,'sender_id',v_message.sender_id,
   'content',v_message.body,'sent_at',v_message.sent_at,
   'read_at',v_message.read_at,'reply_to_id',v_message.reply_to_id);
end;
$$;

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
   'reply_to_id',m.reply_to_id
 ) order by m.sent_at,m.id),'[]'::jsonb) into v_rows
 from (select id,sender_id,body,sent_at,read_at,edited_at,deleted_at,reply_to_id
   from public.direct_messages
   where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)
   order by sent_at desc,id desc limit 100) m;
 return v_rows;
end;
$$;

revoke all on function public.dm_send_reply(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.dm_send_reply(uuid,text,uuid) to authenticated;
commit;
