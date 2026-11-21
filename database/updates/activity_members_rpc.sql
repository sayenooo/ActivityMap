-- Add a small chat-scoped member directory for the ActivityMap pilot.
-- Deploy with the Supabase migration activitymap_chat_members_20261116.
-- Access is strictly limited to a caller who can currently read the chat.
-- Only display names, role labels, and IDs are returned. Never expose email.
begin;
create or replace function public.activity_members(p_activity_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_members jsonb;
begin
  if auth.uid() is null or not private.chat_readable(p_activity_id) then
    raise exception 'chat unavailable' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'user_id', m.user_id,
      'display_name', coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'), 80), ''), 'Participant'),
      'role', case when m.is_organizer then 'Organizer' else 'Participant' end
    ) order by m.is_organizer desc, m.joined_at, m.user_id), '[]'::jsonb)
  into v_members
  from (
    select candidate.user_id, candidate.is_organizer, candidate.joined_at
    from (
      select a.organizer_id as user_id, true as is_organizer,
        a.created_at as joined_at
      from public.activities a where a.id = p_activity_id
      union all
      select p.user_id, false as is_organizer, p.joined_at
      from public.participations p
      join public.activities a on a.id = p.activity_id
      where p.activity_id = p_activity_id and p.left_at is null
        and p.user_id <> a.organizer_id
    ) candidate
    order by candidate.is_organizer desc, candidate.joined_at, candidate.user_id
    limit 100
  ) m
  join auth.users u on u.id = m.user_id;
  return v_members;
end $$;

revoke all on function public.activity_members(uuid) from public, anon, authenticated;
grant execute on function public.activity_members(uuid) to authenticated;
commit;
