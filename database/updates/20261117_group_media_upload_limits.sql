-- Limit per-account group media object creation to 40 per rolling 24h,
-- including orphan uploads from interrupted requests.
begin;
create or replace function private.chat_media_upload_allowed(p_path text,p_mime text)
returns boolean language plpgsql stable security definer set search_path=''
as $$
declare v_activity uuid; v_chat public.chats%rowtype; v_self uuid := (select auth.uid());
begin
 if v_self is null or p_path is null
   or length(p_path)<>114 or p_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|mp4|mov)'
   or split_part(p_path,'/',2)<>v_self::text then return false; end if;
 begin v_activity:=split_part(p_path,'/',1)::uuid; exception when others then return false; end;
 if not private.chat_readable(v_activity) then return false; end if;
 select c.* into v_chat from public.chats c
 join public.activities a on a.id=c.activity_id
 where c.activity_id=v_activity and a.status='ACTIVE' and a.hidden_at is null;
 if not found then return false; end if;
 -- Bound orphaned uploads even when an interrupted publish never created a message.
 -- Count includes the just-uploaded object when called from publish RPC.
 if (select count(*) from storage.objects o
     where o.bucket_id='activitymap-chat-media'
       and split_part(o.name,'/',2)=v_self::text
       and o.created_at>now()-interval '24 hours')>40 then
   return false;
 end if;
 return (p_mime='image/jpeg' and v_chat.allow_photos and right(p_path,4)='.jpg')
     or (p_mime='video/mp4' and v_chat.allow_videos and right(p_path,4)='.mp4')
     or (p_mime='video/quicktime' and v_chat.allow_videos and right(p_path,4)='.mov');
end;
$$;

revoke all on function private.chat_media_upload_allowed(text,text) from public,anon,authenticated;
grant execute on function private.chat_media_upload_allowed(text,text) to authenticated;
commit;
