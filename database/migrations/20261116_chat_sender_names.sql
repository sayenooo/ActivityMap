-- ActivityMap staging: non-destructive sender display names.
-- Existing rows keep 'Participant'; new messages snapshot the sender's
-- self-selected Supabase Auth display name. Never authorize from metadata.
-- The function's existing membership/organizer and 20h checks are unchanged.
begin;

alter table public.messages
  add column if not exists sender_name text not null default 'Participant';

alter table public.messages
  drop constraint if exists messages_sender_name_length;
alter table public.messages
  add constraint messages_sender_name_length
  check (char_length(btrim(sender_name)) between 1 and 80);

create or replace function public.send_message(p_activity_id uuid, p_content text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_act public.activities%rowtype;
  v_msg public.messages%rowtype;
  v_sender_name text;
begin
  select * into v_act from public.activities where id=p_activity_id for update;
  if not private.chat_readable(p_activity_id) or v_act.status='CANCELLED' then
    raise exception 'chat is not writable' using errcode='42501';
  end if;
  -- User metadata is editable, so it is ONLY a visible nickname, never
  -- trusted for roles, identity or participation permission.
  v_sender_name := coalesce(
    nullif(left(btrim(auth.jwt()->'user_metadata'->>'display_name'), 80), ''),
    'Participant'
  );
  insert into public.messages(chat_id,sender_id,content,sender_name)
    select id,auth.uid(),trim(p_content),v_sender_name
    from public.chats where activity_id=p_activity_id returning * into v_msg;
  return to_jsonb(v_msg);
end $$;

-- Prevent default PUBLIC execution of security-definer functions, granting
-- only the existing authenticated chat senders.
revoke all on function public.send_message(uuid,text) from public, anon;
grant execute on function public.send_message(uuid,text) to authenticated;

commit;
