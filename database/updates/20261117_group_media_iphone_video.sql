-- iPhone QuickTime videos and strict literal-dot UUID path validation.
-- Both API and Supabase Storage explicitly accept only JPEG, MP4 or MOV.
begin;
alter table public.group_media
 drop constraint if exists group_media_mime_type_check;
alter table public.group_media add constraint group_media_mime_type_check
 check (mime_type in ('image/jpeg','video/mp4','video/quicktime'));
update storage.buckets set allowed_mime_types=array['image/jpeg','video/mp4','video/quicktime']
 where id='activitymap-chat-media';
create or replace function private.chat_media_upload_allowed(p_path text,p_mime text)
returns boolean language plpgsql stable security definer set search_path=''
as $$
declare v_activity uuid; v_chat public.chats%rowtype; v_self uuid := (select auth.uid());
begin
 if v_self is null or p_path is null
   or p_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|mp4|mov)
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
 v_mime:=case when p_kind='photo' then 'image/jpeg' when right(p_path,4)='.mov' then 'video/quicktime' else 'video/mp4' end;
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
revoke all on function private.chat_media_upload_allowed(text,text) from public,anon,authenticated;
revoke all on function public.group_media_publish(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.group_media_publish(uuid,text,text,integer) to authenticated;
commit;

   or split_part(p_path,'/',2)<>v_self::text then return false; end if;
  begin v_activity:=split_part(p_path,'/',1)::uuid; exception when others then return false; end;
  if not private.chat_readable(v_activity) then return false; end if;
  select c.* into v_chat from public.chats c
  join public.activities a on a.id=c.activity_id
  where c.activity_id=v_activity and a.status='ACTIVE' and a.hidden_at is null;
  if not found then return false; end if;
  return (p_mime='image/jpeg' and v_chat.allow_photos and right(p_path,4)='.jpg')
      or (p_mime='video/mp4' and v_chat.allow_videos and right(p_path,4)='.mp4')
      or (p_mime='video/quicktime' and v_chat.allow_videos and right(p_path,4)='.mov');
end;
$;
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
 v_mime:=case when p_kind='photo' then 'image/jpeg' when right(p_path,4)='.mov' then 'video/quicktime' else 'video/mp4' end;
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
revoke all on function private.chat_media_upload_allowed(text,text) from public,anon,authenticated;
revoke all on function public.group_media_publish(uuid,text,text,integer) from public,anon,authenticated;
grant execute on function public.group_media_publish(uuid,text,text,integer) to authenticated;
commit;
