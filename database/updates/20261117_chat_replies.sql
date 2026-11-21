-- ActivityMap chat replies: additive change safe for existing message clients.
-- Run once on the ActivityMap Supabase project, after checking it has
-- public.messages and the existing private.chat_readable access predicate.
begin;

alter table public.messages add column if not exists reply_to_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.messages'::regclass and conname = 'messages_reply_to_id_fkey'
  ) then
    alter table public.messages
      add constraint messages_reply_to_id_fkey
      foreign key (reply_to_id) references public.messages(id) on delete set null;
  end if;
end
$$;

create index if not exists messages_reply_to_id_idx
  on public.messages(reply_to_id) where reply_to_id is not null;

-- Keep the original send_message(uuid,text) RPC so older clients continue
-- working. A separate RPC validates reply ownership atomically.
create or replace function public.send_message_reply(
  p_activity_id uuid, p_content text, p_reply_to_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_activity public.activities%rowtype;
  v_chat_id uuid;
  v_message public.messages%rowtype;
  v_sender_name text;
  v_content text;
begin
  if auth.uid() is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;

  select * into v_activity from public.activities
  where id = p_activity_id for update;
  if not found or not private.chat_readable(p_activity_id)
     or v_activity.status = 'CANCELLED' then
    raise exception 'chat is not writable' using errcode = '42501';
  end if;

  v_content := btrim(p_content);
  if v_content is null or char_length(v_content) < 1 or char_length(v_content) > 3000 then
    raise exception 'invalid message length' using errcode = '22023';
  end if;
  if p_reply_to_id is null then
    raise exception 'reply target required' using errcode = '22023';
  end if;

  select id into v_chat_id from public.chats where activity_id = p_activity_id;
  if v_chat_id is null or not exists (
    select 1 from public.messages
    where id = p_reply_to_id and chat_id = v_chat_id
  ) then
    raise exception 'reply target is not in this chat' using errcode = '22023';
  end if;

  -- Nicknames are cosmetic metadata, never a source of authorization.
  select coalesce(
    nullif(left(btrim(u.raw_user_meta_data->>'display_name'), 80), ''),
    'Participant'
  ) into v_sender_name
  from auth.users u where u.id = auth.uid();

  insert into public.messages(chat_id, sender_id, content, sender_name, reply_to_id)
  values(v_chat_id, auth.uid(), v_content, coalesce(v_sender_name,'Participant'), p_reply_to_id)
  returning * into v_message;
  return to_jsonb(v_message);
end;
$$;

revoke all on function public.send_message_reply(uuid,text,uuid) from public, anon;
grant execute on function public.send_message_reply(uuid,text,uuid) to authenticated;

commit;
