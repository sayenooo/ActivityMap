-- v245: apply after 20261117_message_reactions.sql and BEFORE deploying backend v245.
-- Never replace the deliberate toggle endpoint with this add-only function.
begin;
create or replace function public.ensure_message_heart(
  p_activity_id uuid, p_message_id uuid
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_chat_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode='42501';
  end if;
  if not private.chat_readable(p_activity_id) then
    raise exception 'Chat unavailable' using errcode='42501';
  end if;
  select m.chat_id into v_chat_id
  from public.messages m
  join public.chats c on c.id=m.chat_id
  where m.id=p_message_id and c.activity_id=p_activity_id and m.deleted_at is null;
  if v_chat_id is null then
    raise exception 'Message is not in this chat or was deleted' using errcode='22023';
  end if;

  -- Same advisory lock as toggle_message_reaction: serialize different devices.
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text),hashtext(p_message_id::text));

  -- No-op if own ❤️ already exists. Replaces another emoji, never deletes.
  insert into public.message_reactions(message_id,user_id,emoji)
    values(p_message_id,auth.uid(),'❤️')
  on conflict(message_id,user_id) do update
    set emoji=excluded.emoji,created_at=now()
    where public.message_reactions.emoji is distinct from excluded.emoji;

  return jsonb_build_object('message_id',p_message_id,'emoji','❤️');
end
$$;
revoke all on function public.ensure_message_heart(uuid,uuid) from public,anon,authenticated;
grant execute on function public.ensure_message_heart(uuid,uuid) to authenticated;
commit;
