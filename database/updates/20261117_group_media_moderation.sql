-- ActivityMap Chat 10.0: private group photo/video with human moderation.
-- Files use caller-JWT Storage RLS, never public buckets or service-role clients.
begin;
alter table public.chats
 add column if not exists allow_photos boolean not null default true,
 add column if not exists allow_videos boolean not null default true,
 add column if not exists review_media boolean not null default false;

create table if not exists public.group_media (
 id uuid primary key default gen_random_uuid(),
 chat_id uuid not null references public.chats(id) on delete cascade,
 message_id uuid not null unique references public.messages(id) on delete cascade,
 uploader_id uuid not null references auth.users(id) on delete cascade,
 object_path text not null unique,
 media_kind text not null check (media_kind in ('photo','video')),
 mime_type text not null check (mime_type in ('image/jpeg','video/mp4')),
 byte_size integer not null check (byte_size between 128 and 15000000),
 status text not null default 'visible' check (status in ('visible','pending','removed')),
 created_at timestamptz not null default now(),
 moderated_at timestamptz,
 moderated_by uuid references auth.users(id)
);
create index if not exists activitymap_group_media_chat on public.group_media(chat_id,message_id);
alter table public.group_media enable row level security;
revoke all on public.group_media from public,anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('activitymap-chat-media','activitymap-chat-media',false,15000000,
       array['image/jpeg','video/mp4'])
on conflict(id) do update set public=false,file_size_limit=15000000,
 allowed_mime_types=array['image/jpeg','video/mp4'];

-- All helpers are in the unexposed private schema and bound to current auth.uid().
create or replace function private.chat_media_upload_allowed(p_path text,p_mime text)
returns boolean language plpgsql stable security definer set search_path=''
as $$
declare v_activity uuid; v_chat public.chats%rowtype; v_self uuid := (select auth.uid());
begin
 if v_self is null or p_path is null
   or p_path !~* '^[0-9a-f]{8}-[0-9a-f-]{27,36}/[0-9a-f]{8}-[0-9a-f-]{27,36}/[0-9a-f]{8}-[0-9a-f-]{27,36}\\.(jpg|mp4)$'
   or split_part(p_path,'/',2)<>v_self::text then return false; end if;
 begin v_activity:=split_part(p_path,'/',1)::uuid; exception when others then return false; end;
 if not private.chat_readable(v_activity) then return false; end if;
 select c.* into v_chat from public.chats c
 join public.activities a on a.id=c.activity_id
 where c.activity_id=v_activity and a.status='ACTIVE' and a.hidden_at is null;
 if not found then return false; end if;
 return (p_mime='image/jpeg' and v_chat.allow_photos and right(p_path,4)='.jpg')
     or (p_mime='video/mp4' and v_chat.allow_videos and right(p_path,4)='.mp4');
end;
$$;
revoke all on function private.chat_media_upload_allowed(text,text) from public,anon,authenticated;

create or replace function private.chat_media_can_read(p_path text)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists (
  select 1 from public.group_media m
  join public.chats c on c.id=m.chat_id
  where m.object_path=p_path and m.status<>'removed'
   and private.chat_readable(c.activity_id)
   and (m.status='visible'
     or m.uploader_id=(select auth.uid())
     or exists(select 1 from public.activities a
          where a.id=c.activity_id and a.organizer_id=(select auth.uid())))
 )
$$;
revoke all on function private.chat_media_can_read(text) from public,anon,authenticated;

drop policy if exists activitymap_group_media_upload on storage.objects;
create policy activitymap_group_media_upload on storage.objects
for insert to authenticated with check (
 bucket_id='activitymap-chat-media'
 and private.chat_media_upload_allowed(name,metadata->>'mimetype')
);
drop policy if exists activitymap_group_media_read on storage.objects;
create policy activitymap_group_media_read on storage.objects
for select to authenticated using (
 bucket_id='activitymap-chat-media' and private.chat_media_can_read(name)
);
drop policy if exists activitymap_group_media_delete on storage.objects;
create policy activitymap_group_media_delete on storage.objects
for delete to authenticated using (
 bucket_id='activitymap-chat-media'
 and exists (
  select 1 from public.group_media m join public.chats c on c.id=m.chat_id
  where m.object_path=name and m.status='removed'
   and (m.uploader_id=(select auth.uid()) or exists (
    select 1 from public.activities a where a.id=c.activity_id
     and a.organizer_id=(select auth.uid())))
 )
);

create or replace function public.group_media_publish(
 p_activity_id uuid,p_path text,p_kind text,p_size integer
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_chat public.chats%rowtype;
 v_message jsonb; v_object record; v_mime text; v_status text;
begin
 if v_actor is null or p_activity_id is null or not private.chat_readable(p_activity_id)
    then raise exception 'chat unavailable' using errcode='42501'; end if;
 select c.* into v_chat from public.chats c
 join public.activities a on a.id=c.activity_id
 where c.activity_id=p_activity_id and a.status='ACTIVE' and a.hidden_at is null
 for update of c;
 if not found then raise exception 'chat is read-only' using errcode='42501'; end if;
 if p_kind not in ('photo','video') or p_kind is null
    or (p_kind='photo' and not v_chat.allow_photos)
    or (p_kind='video' and not v_chat.allow_videos) then
   raise exception 'media type not allowed in this group' using errcode='42501';
 end if;
 v_mime:=case when p_kind='photo' then 'image/jpeg' else 'video/mp4' end;
 if p_path is null
    or split_part(p_path,'/',1)<>p_activity_id::text
    or split_part(p_path,'/',2)<>v_actor::text
    or not private.chat_media_upload_allowed(p_path,v_mime)
    or p_size is null or p_size not between 128 and 15000000 then
    raise exception 'invalid media object' using errcode='22023';
 end if;
 if exists(select 1 from public.group_media where object_path=p_path) then
   raise exception 'media already published' using errcode='23505'; end if;
 select o.name,o.metadata into v_object from storage.objects o
  where o.bucket_id='activitymap-chat-media' and o.name=p_path;
 if not found or coalesce((v_object.metadata->>'size')::numeric,-1)<>p_size
   or v_object.metadata->>'mimetype'<>v_mime then
   raise exception 'media object not verified' using errcode='22023';
 end if;
 v_message:=public.send_message(p_activity_id,case when p_kind='photo' then '📷 Photo' else '🎬 Video' end);
 v_status:=case when v_chat.review_media then 'pending' else 'visible' end;
 insert into public.group_media(chat_id,message_id,uploader_id,object_path,media_kind,mime_type,byte_size,status)
 values(v_chat.id,(v_message->>'id')::uuid,v_actor,p_path,p_kind,v_mime,p_size,v_status);
 return v_message || jsonb_build_object('media',jsonb_build_object('kind',p_kind,'status',v_status));
end;
$$;
revoke all on function public.group_media_publish(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.group_media_publish(uuid,text,text,integer) to authenticated;

create or replace function public.group_media_list(p_activity_id uuid)
returns jsonb language sql stable security definer set search_path=''
as $$
 select coalesce(jsonb_agg(jsonb_build_object(
  'message_id',m.message_id,'kind',m.media_kind,
  'status',case when m.status='pending' and m.uploader_id<>(select auth.uid())
      and not exists(select 1 from public.activities a
            where a.id=p_activity_id and a.organizer_id=(select auth.uid()))
       then 'pending' else m.status end
  )),'[]'::jsonb)
 from public.group_media m join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and private.chat_readable(p_activity_id)
$$;
revoke all on function public.group_media_list(uuid) from public,anon,authenticated;
grant execute on function public.group_media_list(uuid) to authenticated;

create or replace function public.group_media_fetch(p_activity_id uuid,p_message_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_media public.group_media%rowtype; v_actor uuid:=(select auth.uid());
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
    then raise exception 'chat unavailable' using errcode='42501'; end if;
 select m.* into v_media from public.group_media m
 join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and m.message_id=p_message_id;
 if not found or v_media.status='removed' then return null; end if;
 if v_media.status='pending' and v_media.uploader_id<>v_actor
   and not exists(select 1 from public.activities a where a.id=p_activity_id
     and a.organizer_id=v_actor) then return null; end if;
 return jsonb_build_object('path',v_media.object_path,'mime',v_media.mime_type,'kind',v_media.media_kind);
end;
$$;
revoke all on function public.group_media_fetch(uuid,uuid) from public,anon,authenticated;
grant execute on function public.group_media_fetch(uuid,uuid) to authenticated;

create or replace function public.group_media_moderate(
 p_activity_id uuid,p_message_id uuid,p_action text
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_row public.group_media%rowtype;
 v_organizer boolean;
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   or p_action not in ('approve','remove') or p_action is null then
    raise exception 'action unavailable' using errcode='42501'; end if;
 select a.organizer_id=v_actor into v_organizer from public.activities a
 where a.id=p_activity_id;
 if not coalesce(v_organizer,false) and p_action<>'remove' then
   raise exception 'organizer approval required' using errcode='42501'; end if;
 select m.* into v_row from public.group_media m
 join public.chats c on c.id=m.chat_id
 where c.activity_id=p_activity_id and m.message_id=p_message_id for update of m;
 if not found then raise exception 'media unavailable' using errcode='42501'; end if;
 if not v_organizer and v_row.uploader_id<>v_actor then
   raise exception 'not permitted to remove this media' using errcode='42501'; end if;
 if p_action='approve' and v_row.status<>'pending' then
    raise exception 'media not awaiting review' using errcode='22023'; end if;
 if v_row.status='removed' then return jsonb_build_object('status','removed','path',v_row.object_path); end if;
 update public.group_media
 set status=case when p_action='approve' then 'visible' else 'removed' end,
     moderated_at=now(),moderated_by=v_actor where id=v_row.id;
 return jsonb_build_object('status',
   case when p_action='approve' then 'visible' else 'removed' end,
   'path',v_row.object_path);
end;
$$;
revoke all on function public.group_media_moderate(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.group_media_moderate(uuid,uuid,text) to authenticated;

create or replace function public.group_chat_settings(
 p_activity_id uuid,p_photos boolean default null,p_videos boolean default null,
 p_review boolean default null,p_update boolean default false
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_actor uuid:=(select auth.uid()); v_chat public.chats%rowtype; v_admin boolean;
begin
 if v_actor is null or not private.chat_readable(p_activity_id)
   then raise exception 'chat unavailable' using errcode='42501'; end if;
 select (a.organizer_id=v_actor) into v_admin
 from public.activities a where a.id=p_activity_id;
 select * into v_chat from public.chats where activity_id=p_activity_id for update;
 if not found then raise exception 'chat unavailable' using errcode='42501'; end if;
 if p_update then
   if not v_admin then raise exception 'only organizer may change group settings' using errcode='42501'; end if;
   if p_photos is null or p_videos is null or p_review is null then
      raise exception 'all settings are required' using errcode='22023'; end if;
   update public.chats set allow_photos=p_photos,allow_videos=p_videos,review_media=p_review
    where id=v_chat.id returning * into v_chat;
 end if;
 return jsonb_build_object('can_manage',v_admin,'allow_photos',v_chat.allow_photos,
 'allow_videos',v_chat.allow_videos,'review_media',v_chat.review_media,
 'pinned_message_id',v_chat.pinned_message_id);
end;
$$;
revoke all on function public.group_chat_settings(uuid,boolean,boolean,boolean,boolean) from public,anon,authenticated;
grant execute on function public.group_chat_settings(uuid,boolean,boolean,boolean,boolean) to authenticated;
commit;
