-- v107 Group roles and moderation. Apply after 20261117_chat_pins_and_friend_recovery.sql
-- and 20261117_group_media_moderation.sql; previous API versions remain compatible.
begin;

create table if not exists public.group_chat_admins (
 activity_id uuid not null references public.activities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 assigned_by uuid not null references auth.users(id),
 assigned_at timestamptz not null default now(),
 primary key(activity_id,user_id)
);
create table if not exists public.group_chat_removals (
 activity_id uuid not null references public.activities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 removed_by uuid not null references auth.users(id),
 removed_at timestamptz not null default now(),
 primary key(activity_id,user_id)
);
alter table public.group_chat_admins enable row level security;
alter table public.group_chat_removals enable row level security;
revoke all on public.group_chat_admins,public.group_chat_removals from public,anon,authenticated;

-- The organizer is always a moderator even with no group_chat_admins row.
create or replace function private.group_chat_moderator107(p_activity_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select (select auth.uid()) is not null and exists(
   select 1 from public.activities a
   where a.id=p_activity_id and a.hidden_at is null
     and (a.organizer_id=(select auth.uid()) or exists(
       select 1 from public.group_chat_admins ga
       join public.participations p on p.activity_id=ga.activity_id
         and p.user_id=ga.user_id and p.left_at is null
       where ga.activity_id=a.id and ga.user_id=(select auth.uid())
     ))
 );
$$;
revoke all on function private.group_chat_moderator107(uuid) from public,anon,authenticated;

-- An excluded participant cannot bypass removal by calling join_activity again.
-- The block is reversible by the organizer's explicit restore command.
create or replace function private.group_chat_no_rejoin107()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.left_at is null and exists(
  select 1 from public.group_chat_removals r
  where r.activity_id=new.activity_id and r.user_id=new.user_id
 ) then
  raise exception 'removed from this activity' using errcode='42501';
 end if;
 return new;
end;
$$;
revoke all on function private.group_chat_no_rejoin107() from public,anon,authenticated;
drop trigger if exists group_chat_no_rejoin107 on public.participations;
create trigger group_chat_no_rejoin107
 before insert or update of left_at on public.participations
 for each row execute function private.group_chat_no_rejoin107();

-- All grants originate with the activity organizer. Delegated admins cannot
-- promote themselves or others, demote peers, or demote the organizer.
create or replace function public.group_chat_set_admin107(
 p_activity_id uuid,p_target_id uuid,p_admin boolean
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_organizer uuid;
begin
 if v_actor is null or p_target_id is null or p_admin is null
   or not private.chat_readable(p_activity_id) then
   raise exception 'member management unavailable' using errcode='42501';
 end if;
 select organizer_id into v_organizer from public.activities
 where id=p_activity_id and hidden_at is null for update;
 if v_organizer is null or v_actor<>v_organizer or p_target_id=v_organizer then
   raise exception 'organizer required' using errcode='42501';
 end if;
 if not exists(select 1 from public.participations
   where activity_id=p_activity_id and user_id=p_target_id and left_at is null) then
   raise exception 'active participant required' using errcode='42501';
 end if;
 if p_admin then
   insert into public.group_chat_admins(activity_id,user_id,assigned_by)
   values(p_activity_id,p_target_id,v_actor)
   on conflict(activity_id,user_id) do update
     set assigned_by=excluded.assigned_by,assigned_at=now();
 else
   delete from public.group_chat_admins
   where activity_id=p_activity_id and user_id=p_target_id;
 end if;
 return jsonb_build_object('role',case when p_admin then 'Admin' else 'Participant' end);
end;
$$;

-- Admins can remove regular participants. Only the organizer can remove
-- or demote another admin; nobody can remove the organizer.
create or replace function public.group_chat_remove_member107(
 p_activity_id uuid,p_target_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_organizer uuid;
begin
 if v_actor is null or p_target_id is null
   or not private.chat_readable(p_activity_id)
   or not private.group_chat_moderator107(p_activity_id) then
   raise exception 'moderator required' using errcode='42501';
 end if;
 select organizer_id into v_organizer from public.activities
 where id=p_activity_id and hidden_at is null for update;
 if v_organizer is null or p_target_id=v_organizer or p_target_id=v_actor then
   raise exception 'cannot remove organizer or self' using errcode='42501';
 end if;
 if v_actor<>v_organizer and exists(select 1 from public.group_chat_admins
   where activity_id=p_activity_id and user_id=p_target_id) then
   raise exception 'only organizer may remove an admin' using errcode='42501';
 end if;
 if not exists(select 1 from public.participations
   where activity_id=p_activity_id and user_id=p_target_id and left_at is null) then
   raise exception 'active participant required' using errcode='42501';
 end if;
 insert into public.group_chat_removals(activity_id,user_id,removed_by)
 values(p_activity_id,p_target_id,v_actor)
 on conflict(activity_id,user_id) do update
 set removed_by=excluded.removed_by,removed_at=now();
 update public.participations set left_at=now()
 where activity_id=p_activity_id and user_id=p_target_id and left_at is null;
 delete from public.group_chat_admins
 where activity_id=p_activity_id and user_id=p_target_id;
 return jsonb_build_object('removed',true,'user_id',p_target_id);
end;
$$;

create or replace function public.group_chat_removed_members107(p_activity_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_organizer uuid; v_result jsonb;
begin
 if (select auth.uid()) is null or not private.chat_readable(p_activity_id)
   or not private.group_chat_moderator107(p_activity_id) then
   raise exception 'moderator required' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
  'user_id',r.user_id,
  'display_name',coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'),80),''),'Participant')
  ) order by r.removed_at desc),'[]'::jsonb) into v_result
 from (select * from public.group_chat_removals
       where activity_id=p_activity_id order by removed_at desc limit 100) r
 join auth.users u on u.id=r.user_id;
 return v_result;
end;
$$;

-- Restore removes only the rejoin block: the removed person must explicitly join again.
create or replace function public.group_chat_allow_rejoin107(
 p_activity_id uuid,p_target_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_organizer uuid;
begin
 if (select auth.uid()) is null or p_target_id is null
   or not private.chat_readable(p_activity_id) then
   raise exception 'organizer required' using errcode='42501';
 end if;
 select organizer_id into v_organizer from public.activities
 where id=p_activity_id and hidden_at is null for update;
 if v_organizer is null or v_organizer<>(select auth.uid()) then
   raise exception 'organizer required' using errcode='42501';
 end if;
 delete from public.group_chat_removals
 where activity_id=p_activity_id and user_id=p_target_id;
 if not found then raise exception 'member was not removed' using errcode='P0002'; end if;
 return jsonb_build_object('allow_rejoin',true,'user_id',p_target_id);
end;
$$;

-- Keep the existing RPC signature and old client payloads.
create or replace function public.activity_members(p_activity_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_members jsonb;
begin
 if auth.uid() is null or not private.chat_readable(p_activity_id) then
   raise exception 'chat unavailable' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(jsonb_build_object(
   'user_id',m.user_id,
   'display_name',coalesce(nullif(left(btrim(u.raw_user_meta_data->>'display_name'),80),''),'Participant'),
   'role',case when m.is_organizer then 'Organizer'
               when ga.user_id is not null then 'Admin' else 'Participant' end
  ) order by m.is_organizer desc,(ga.user_id is not null) desc,m.joined_at,m.user_id),'[]'::jsonb)
 into v_members
 from (
  select candidate.user_id,candidate.is_organizer,candidate.joined_at
  from (
   select a.organizer_id as user_id,true as is_organizer,a.created_at as joined_at
   from public.activities a where a.id=p_activity_id
   union all
   select p.user_id,false as is_organizer,p.joined_at
   from public.participations p
   join public.activities a on a.id=p.activity_id
   where p.activity_id=p_activity_id and p.left_at is null
    and p.user_id<>a.organizer_id
  ) candidate order by candidate.is_organizer desc,candidate.joined_at,candidate.user_id limit 100
 ) m
 join auth.users u on u.id=m.user_id
 left join public.group_chat_admins ga on ga.activity_id=p_activity_id and ga.user_id=m.user_id;
 return v_members;
end;
$$;

create or replace function public.group_chat_settings(
 p_activity_id uuid,p_photos boolean default null,p_videos boolean default null,
 p_review boolean default null,p_update boolean default false
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_chat public.chats%rowtype;
 v_admin boolean; v_owner boolean;
begin
 if v_actor is null or not private.chat_readable(p_activity_id) then
   raise exception 'chat unavailable' using errcode='42501'; end if;
 select a.organizer_id=v_actor into v_owner from public.activities a where a.id=p_activity_id;
 v_admin:=private.group_chat_moderator107(p_activity_id);
 select * into v_chat from public.chats where activity_id=p_activity_id for update;
 if not found then raise exception 'chat unavailable' using errcode='42501'; end if;
 if p_update then
   if not v_admin then raise exception 'admin required to edit settings' using errcode='42501'; end if;
   if p_photos is null or p_videos is null or p_review is null then
     raise exception 'all settings are required' using errcode='22023'; end if;
   update public.chats set allow_photos=p_photos,allow_videos=p_videos,review_media=p_review
   where id=v_chat.id returning * into v_chat;
 end if;
 return jsonb_build_object(
  'can_manage',v_admin,'is_organizer',coalesce(v_owner,false),
  'allow_photos',v_chat.allow_photos,'allow_videos',v_chat.allow_videos,
  'review_media',v_chat.review_media,'pinned_message_id',v_chat.pinned_message_id);
end;
$$;

-- Any admin may pin any message IN THIS GROUP, regardless of sender.
create or replace function public.chat_pin_message(p_activity_id uuid,p_message_id uuid default null)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_chat_id uuid;
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   or not private.group_chat_moderator107(p_activity_id) then
   raise exception 'admin required to pin messages' using errcode='42501'; end if;
 select id into v_chat_id from public.chats where activity_id=p_activity_id for update;
 if v_chat_id is null then raise exception 'chat unavailable' using errcode='42501'; end if;
 if p_message_id is not null and not exists(
   select 1 from public.messages m
   where m.id=p_message_id and m.chat_id=v_chat_id and m.deleted_at is null
 ) then raise exception 'message does not belong to this chat' using errcode='42501'; end if;
 update public.chats set pinned_message_id=p_message_id where id=v_chat_id;
 return jsonb_build_object('message_id',p_message_id);
end;
$$;

-- Delegated admins can approve/reject group media too.
create or replace function public.group_media_moderate(
 p_activity_id uuid,p_message_id uuid,p_action text
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_row public.group_media%rowtype;
 v_mod boolean;
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   or p_action not in ('approve','remove') or p_action is null then
    raise exception 'action unavailable' using errcode='42501'; end if;
 v_mod:=private.group_chat_moderator107(p_activity_id);
 if not v_mod and p_action<>'remove' then
   raise exception 'admin approval required' using errcode='42501'; end if;
 select m.* into v_row from public.group_media m
 join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and m.message_id=p_message_id for update of m;
 if not found then raise exception 'media unavailable' using errcode='42501'; end if;
 if not v_mod and v_row.uploader_id<>v_actor then
   raise exception 'not permitted to remove this media' using errcode='42501'; end if;
 if p_action='approve' and v_row.status<>'pending' then
    raise exception 'media not awaiting review' using errcode='22023'; end if;
 if v_row.status='removed' then return jsonb_build_object('status','removed','path',v_row.object_path); end if;
 update public.group_media
 set status=case when p_action='approve' then 'visible' else 'removed' end,
     moderated_at=now(),moderated_by=v_actor where id=v_row.id;
 return jsonb_build_object('status',case when p_action='approve' then 'visible' else 'removed' end,
 'path',v_row.object_path);
end;
$$;
-- Only existing chat participants/admins may inspect pending media.
create or replace function private.chat_media_can_read(p_path text)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(
  select 1 from public.group_media m join public.chats c on c.id=m.chat_id
  where m.object_path=p_path and m.status<>'removed'
   and private.chat_readable(c.activity_id)
   and (m.status='visible' or m.uploader_id=(select auth.uid())
     or private.group_chat_moderator107(c.activity_id))
 )
$$;
revoke all on function private.chat_media_can_read(text) from public,anon,authenticated;

create or replace function public.group_media_fetch(p_activity_id uuid,p_message_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_media public.group_media%rowtype; v_actor uuid:=(select auth.uid());
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   then raise exception 'chat unavailable' using errcode='42501'; end if;
 select m.* into v_media from public.group_media m join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and m.message_id=p_message_id;
 if not found or v_media.status='removed' then return null; end if;
 if v_media.status='pending' and v_media.uploader_id<>v_actor
   and not private.group_chat_moderator107(p_activity_id) then return null; end if;
 return jsonb_build_object('path',v_media.object_path,'mime',v_media.mime_type,'kind',v_media.media_kind);
end;
$$;

create or replace function public.group_media_list(p_activity_id uuid)
returns jsonb language sql stable security definer set search_path=''
as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'message_id',m.message_id,'kind',m.media_kind,
  'status',case when m.status='pending' and m.uploader_id<>(select auth.uid())
   and not private.group_chat_moderator107(p_activity_id)
   then 'pending' else m.status end
 )),'[]'::jsonb)
 from public.group_media m join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and private.chat_readable(p_activity_id)
$$;

revoke all on function public.group_chat_set_admin107(uuid,uuid,boolean),
 public.group_chat_remove_member107(uuid,uuid),public.group_chat_removed_members107(uuid),
 public.group_chat_allow_rejoin107(uuid,uuid) from public,anon,authenticated;
grant execute on function public.group_chat_set_admin107(uuid,uuid,boolean),
 public.group_chat_remove_member107(uuid,uuid),public.group_chat_removed_members107(uuid),
 public.group_chat_allow_rejoin107(uuid,uuid) to authenticated;
-- Existing RPC grants and caller-JWT access are preserved.
commit;
