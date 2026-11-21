-- ActivityMap Chat 11.0: author-owned message editing and soft deletion.
-- Never delete the row: replies retain stable references and no other user
-- can edit another author's content. Media attachments are excluded.
begin;
alter table public.messages add column if not exists edited_at timestamptz;
alter table public.messages add column if not exists deleted_at timestamptz;
alter table public.direct_messages add column if not exists edited_at timestamptz;
alter table public.direct_messages add column if not exists deleted_at timestamptz;

create or replace function public.chat_message_edit(
 p_activity_id uuid,p_message_id uuid,p_content text
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid());
 v_msg public.messages%rowtype; v_text text := btrim(p_content);
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   or not exists(select 1 from public.activities a
     where a.id=p_activity_id and a.status='ACTIVE' and a.hidden_at is null)
 then raise exception 'chat unavailable' using errcode='42501'; end if;
 if v_text is null or char_length(v_text) not between 1 and 2000
    or position(chr(0) in v_text)>0 then
   raise exception 'message must contain 1-2000 characters' using errcode='22023';
 end if;
 select m.* into v_msg from public.messages m join public.chats c on c.id=m.chat_id
   where c.activity_id=p_activity_id and m.id=p_message_id for update of m;
 if not found or v_msg.sender_id<>v_actor or v_msg.deleted_at is not null then
   raise exception 'message not editable' using errcode='42501'; end if;
 if v_msg.sent_at<now()-interval '48 hours' then
   raise exception 'message edit window expired' using errcode='22023'; end if;
 if exists(select 1 from public.group_media gm where gm.message_id=p_message_id)
   then raise exception 'media messages cannot be text-edited' using errcode='22023'; end if;
 update public.messages
   set content=v_text,edited_at=now()
   where id=p_message_id returning * into v_msg;
 return to_jsonb(v_msg);
end;
$$;
revoke all on function public.chat_message_edit(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.chat_message_edit(uuid,uuid,text) to authenticated;

create or replace function public.chat_message_delete(
 p_activity_id uuid,p_message_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_msg public.messages%rowtype;
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
    or not exists(select 1 from public.activities a
       where a.id=p_activity_id and a.status='ACTIVE' and a.hidden_at is null)
 then raise exception 'chat unavailable' using errcode='42501'; end if;
 select m.* into v_msg from public.messages m join public.chats c on c.id=m.chat_id
   where c.activity_id=p_activity_id and m.id=p_message_id for update of m;
 if not found or v_msg.sender_id<>v_actor then
   raise exception 'only the message author may delete it' using errcode='42501'; end if;
 if v_msg.deleted_at is not null then return to_jsonb(v_msg); end if;
 if exists(select 1 from public.group_media gm where gm.message_id=p_message_id)
   then raise exception 'remove attachments using group moderation' using errcode='22023'; end if;
 update public.messages
   set content='Message deleted',deleted_at=now()
   where id=p_message_id returning * into v_msg;
 update public.chats set pinned_message_id=null
   where activity_id=p_activity_id and pinned_message_id=p_message_id;
 return to_jsonb(v_msg);
end;
$$;
revoke all on function public.chat_message_delete(uuid,uuid) from public,anon,authenticated;
grant execute on function public.chat_message_delete(uuid,uuid) to authenticated;

create or replace function public.dm_message_edit(
 p_peer uuid,p_message_id uuid,p_content text
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_msg public.direct_messages%rowtype;
 v_text text := btrim(p_content);
begin
 if not private.dm_friend_access(p_peer) then
   raise exception 'direct messages require active friendship' using errcode='42501'; end if;
 if v_text is null or char_length(v_text) not between 1 and 2000
    or position(chr(0) in v_text)>0 then
   raise exception 'message must contain 1-2000 characters' using errcode='22023'; end if;
 select * into v_msg from public.direct_messages
   where id=p_message_id and user_low=least(v_actor,p_peer)
     and user_high=greatest(v_actor,p_peer) for update;
 if not found or v_msg.sender_id<>v_actor or v_msg.deleted_at is not null then
   raise exception 'message not editable' using errcode='42501'; end if;
 if v_msg.sent_at<now()-interval '48 hours' then
   raise exception 'message edit window expired' using errcode='22023'; end if;
 update public.direct_messages set body=v_text,edited_at=now()
  where id=p_message_id returning * into v_msg;
 return jsonb_build_object('id',v_msg.id,'sender_id',v_msg.sender_id,
   'content',v_msg.body,'sent_at',v_msg.sent_at,'read_at',v_msg.read_at,
   'edited_at',v_msg.edited_at,'deleted_at',v_msg.deleted_at);
end;
$$;
revoke all on function public.dm_message_edit(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.dm_message_edit(uuid,uuid,text) to authenticated;

create or replace function public.dm_message_delete(
 p_peer uuid,p_message_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_msg public.direct_messages%rowtype;
begin
 if not private.dm_friend_access(p_peer) then
   raise exception 'direct messages require active friendship' using errcode='42501'; end if;
 select * into v_msg from public.direct_messages
   where id=p_message_id and user_low=least(v_actor,p_peer)
     and user_high=greatest(v_actor,p_peer) for update;
 if not found or v_msg.sender_id<>v_actor then
   raise exception 'only the message author may delete it' using errcode='42501'; end if;
 if v_msg.deleted_at is null then
   update public.direct_messages set body='Message deleted',deleted_at=now()
    where id=p_message_id returning * into v_msg;
 end if;
 return jsonb_build_object('id',v_msg.id,'sender_id',v_msg.sender_id,
   'content',v_msg.body,'sent_at',v_msg.sent_at,'read_at',v_msg.read_at,
   'edited_at',v_msg.edited_at,'deleted_at',v_msg.deleted_at);
end;
$$;
revoke all on function public.dm_message_delete(uuid,uuid) from public,anon,authenticated;
grant execute on function public.dm_message_delete(uuid,uuid) to authenticated;

-- DMs use a SECURITY DEFINER API, so explicitly return the edit/delete flags.
create or replace function public.dm_thread(p_peer uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_actor uuid := (select auth.uid()); v_rows jsonb;
begin
 if not private.dm_friend_access(p_peer) then
   raise exception 'direct messages require active friendship' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',m.id,'sender_id',m.sender_id,'content',m.body,
   'sent_at',m.sent_at,'read_at',m.read_at,
   'edited_at',m.edited_at,'deleted_at',m.deleted_at
 ) order by m.sent_at,m.id),'[]'::jsonb) into v_rows
 from (select id,sender_id,body,sent_at,read_at,edited_at,deleted_at
   from public.direct_messages
   where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)
   order by sent_at desc,id desc limit 100) m;
 return v_rows;
end;
$$;
revoke all on function public.dm_thread(uuid) from public,anon,authenticated;
grant execute on function public.dm_thread(uuid) to authenticated;
commit;
