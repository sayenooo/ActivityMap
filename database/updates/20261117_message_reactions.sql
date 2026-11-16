-- ActivityMap: per-message reactions (additive, no changes to existing sends).
begin;
create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('❤️','😂','👍','🔥','😮','😢')),
  created_at timestamptz not null default now(),
  primary key (message_id,user_id)
);
create index if not exists message_reactions_by_message on public.message_reactions(message_id);
alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from public,anon,authenticated;
grant select on public.message_reactions to authenticated;
drop policy if exists reaction_visible_to_chat_members on public.message_reactions;
create policy reaction_visible_to_chat_members on public.message_reactions
  for select to authenticated
  using (exists (
    select 1 from public.messages m join public.chats c on c.id=m.chat_id
    where m.id=message_id and private.chat_readable(c.activity_id)
  ));

create or replace function public.toggle_message_reaction(
  p_activity_id uuid, p_message_id uuid, p_emoji text
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_chat_id uuid; v_existing text; v_result text;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode='42501';
  end if;
  if p_emoji is null or p_emoji not in ('❤️','😂','👍','🔥','😮','😢') then
    raise exception 'Unsupported reaction' using errcode='22023';
  end if;
  if not private.chat_readable(p_activity_id) then
    raise exception 'Chat unavailable' using errcode='42501';
  end if;
  -- Reactions are allowed on readable chats including after read-only closure
  -- but never after the existing 20h chat-access window has elapsed.
  select m.chat_id into v_chat_id
  from public.messages m join public.chats c on c.id=m.chat_id
  where m.id=p_message_id and c.activity_id=p_activity_id;
  if v_chat_id is null then
    raise exception 'Message is not in this chat' using errcode='22023';
  end if;
  -- Serialize competing toggles of the same user's reaction.
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text), hashtext(p_message_id::text));
  select emoji into v_existing from public.message_reactions
    where message_id=p_message_id and user_id=auth.uid();
  if v_existing=p_emoji then
    delete from public.message_reactions where message_id=p_message_id and user_id=auth.uid();
    v_result:=null;
  else
    insert into public.message_reactions(message_id,user_id,emoji)
    values(p_message_id,auth.uid(),p_emoji)
    on conflict(message_id,user_id)
      do update set emoji=excluded.emoji,created_at=now();
    v_result:=p_emoji;
  end if;
  return jsonb_build_object('message_id',p_message_id,'emoji',v_result);
end
$$;
revoke all on function public.toggle_message_reaction(uuid,uuid,text) from public,anon;
grant execute on function public.toggle_message_reaction(uuid,uuid,text) to authenticated;
commit;
