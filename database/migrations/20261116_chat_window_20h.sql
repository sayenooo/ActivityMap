-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.
-- This migration changes only the chat access window from 24h to 20h.
-- It does not drop tables, delete data or grant additional privileges.
begin;

create or replace function private.chat_readable(p_activity_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.activities a where a.id = p_activity_id and a.hidden_at is null
      and (private.is_member(a.id) or a.organizer_id = auth.uid())
      and now() < case when a.status = 'CANCELLED' then a.cancelled_at else a.end_at end
                  + interval '20 hours'
  )
$$;

create or replace function public.chat_access(p_activity_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_act public.activities%rowtype;
  v_chat_id uuid;
begin
  if not private.chat_readable(p_activity_id) then
    raise exception 'chat unavailable' using errcode='42501';
  end if;
  select * into v_act from public.activities where id=p_activity_id;
  select id into v_chat_id from public.chats where activity_id=p_activity_id;
  return jsonb_build_object(
    'chat_id', v_chat_id,
    'status', case when v_act.status='CANCELLED' then 'READ_ONLY' else 'ACTIVE' end,
    'closes_at', case when v_act.status='CANCELLED' then v_act.cancelled_at else v_act.end_at end
                 + interval '20 hours',
    'notice', case when v_act.status='CANCELLED'
      then 'This activity was cancelled. Chat is read-only for 20 hours.'
      else null end
  );
end $$;

commit;
