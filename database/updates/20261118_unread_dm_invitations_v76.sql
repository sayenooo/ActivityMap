-- v76: authoritative unread inbound ActivityMap invitation counts per friend DM.
-- Apply AFTER 20261117_direct_messages.sql AND 20261117_message_edit_delete.sql.
-- Invitations are recognized text, not verified join authorizations. No body/IDs
-- beyond the existing last_message preview leave the user's friend-scoped inbox.
begin;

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
    'unread_count',coalesce(unread.total,0),
    'unread_invitation_count',coalesce(unread.invitation_total,0)
  ) order by latest.sent_at desc),'[]'::jsonb)
  into v_rows from (
    select case when c.user_low=v_self then c.user_high else c.user_low end as peer,
      c.user_low,c.user_high
    from public.friend_connections c
    where (c.user_low=v_self or c.user_high=v_self) and c.status='ACCEPTED'
      -- Preserve the deployed DM inbox's additional blocked-user protection.
      and not private.blocked_pair(case when c.user_low=v_self then c.user_high else c.user_low end)
  ) v
  join auth.users u on u.id=v.peer
  join lateral (
    select m.body,m.sent_at from public.direct_messages m
    where m.user_low=v.user_low and m.user_high=v.user_high
    order by m.sent_at desc,m.id desc limit 1
  ) latest on true
  left join lateral (
    select count(*)::integer as total,
      count(*) filter(where
        m.deleted_at is null
        and char_length(m.body) <= 2000
        and split_part(m.body,E'\n',1) = '✨ ActivityMap invitation'
        and split_part(m.body,E'\n',2) = ''
        and char_length(split_part(m.body,E'\n',3)) between 1 and 120
        and split_part(m.body,E'\n',3) = btrim(split_part(m.body,E'\n',3))
        and left(split_part(m.body,E'\n',4),2) = '📅 '
        and left(split_part(m.body,E'\n',5),2) = '📍 '
        and split_part(m.body,E'\n',6) = ''
        and split_part(m.body,E'\n',7) in (
          'Check availability in ActivityMap before joining.',
          'Registration is currently closed. Check the activity details for updates.'
        )
        and split_part(m.body,E'\n',8) =
          'Open ActivityMap → Explore and search for "' ||
          split_part(m.body,E'\n',3) || '".'
        and (
          split_part(m.body,E'\n',9) = ''
          or split_part(m.body,E'\n',9) ~* '^ActivityMap event ID: [0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        )
        and split_part(m.body,E'\n',10) = ''
      )::integer as invitation_total
    from public.direct_messages m
    where m.user_low=v.user_low and m.user_high=v.user_high
      and m.sender_id=v.peer and m.read_at is null
  ) unread on true;
  return v_rows;
end;
$$;

revoke all on function public.dm_inbox() from public,anon,authenticated;
grant execute on function public.dm_inbox() to authenticated;
commit;
