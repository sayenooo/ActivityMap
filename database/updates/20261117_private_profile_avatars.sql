-- Social 2.0: private avatar objects, explicit photo consent, no public URLs.
-- Existing About me visibility is independent of avatar visibility.
begin;

alter table public.social_profiles
  add column if not exists avatar_version bigint not null default 0,
  add column if not exists avatar_is_shared boolean not null default false;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('activitymap-private-avatars', 'activitymap-private-avatars', false, 1000000, array['image/jpeg'])
on conflict (id) do update set public=false, file_size_limit=1000000,
  allowed_mime_types=array['image/jpeg'];

-- A private-schema helper may inspect the private photo consent and current
-- chat access, without granting general SELECT of other people's social_profiles.
create or replace function private.activity_avatar_readable(p_owner text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare v_owner uuid;
begin
  if (select auth.uid()) is null or p_owner is null or
     p_owner !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  v_owner := p_owner::uuid;
  if v_owner = (select auth.uid()) then return true; end if;
  return exists (
    select 1 from public.social_profiles sp
    where sp.user_id = v_owner and sp.avatar_is_shared = true
      and sp.avatar_version > 0
      and exists (
        select 1 from public.activities a
        where (a.organizer_id = v_owner or exists (
          select 1 from public.participations p
          where p.activity_id=a.id and p.user_id=v_owner and p.left_at is null
        ))
        and private.chat_readable(a.id)
      )
  );
end;
$$;

revoke all on function private.activity_avatar_readable(text) from public, anon, authenticated;
grant execute on function private.activity_avatar_readable(text) to authenticated;

drop policy if exists activitymap_avatar_upload_own on storage.objects;
create policy activitymap_avatar_upload_own on storage.objects for insert to authenticated
with check (bucket_id='activitymap-private-avatars'
  and name=(select auth.uid())::text || '/avatar.jpg');

drop policy if exists activitymap_avatar_read_authorized on storage.objects;
create policy activitymap_avatar_read_authorized on storage.objects for select to authenticated
using (bucket_id='activitymap-private-avatars'
  and name=split_part(name,'/',1) || '/avatar.jpg'
  and private.activity_avatar_readable(split_part(name,'/',1)));

drop policy if exists activitymap_avatar_update_own on storage.objects;
create policy activitymap_avatar_update_own on storage.objects for update to authenticated
using (bucket_id='activitymap-private-avatars'
  and name=(select auth.uid())::text || '/avatar.jpg')
with check (bucket_id='activitymap-private-avatars'
  and name=(select auth.uid())::text || '/avatar.jpg');

drop policy if exists activitymap_avatar_delete_own on storage.objects;
create policy activitymap_avatar_delete_own on storage.objects for delete to authenticated
using (bucket_id='activitymap-private-avatars'
  and name=(select auth.uid())::text || '/avatar.jpg');

-- Same-group profile previews expose a version token, never a Storage path or
-- a public signed link. The read itself is enforced by storage RLS.
create or replace function public.activity_member_social_profile(
  p_activity_id uuid, p_member_id uuid
) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare v_bio text; v_version bigint;
begin
  if (select auth.uid()) is null or p_member_id is null
    or not private.chat_readable(p_activity_id) then
    raise exception 'chat unavailable' using errcode='42501';
  end if;
  if not exists (
    select 1 from public.activities a where a.id=p_activity_id and (
      a.organizer_id=p_member_id or exists (
        select 1 from public.participations p
        where p.activity_id=a.id and p.user_id=p_member_id and p.left_at is null
      )
    )
  ) then return null; end if;

  select case when sp.is_shared then nullif(sp.bio,'') else null end,
         case when sp.avatar_is_shared and sp.avatar_version > 0
           then sp.avatar_version else null end
    into v_bio, v_version
  from public.social_profiles sp where sp.user_id=p_member_id;
  if v_bio is null and v_version is null then return null; end if;
  return jsonb_build_object('bio',v_bio,'avatar_version',v_version);
end;
$$;
revoke all on function public.activity_member_social_profile(uuid,uuid)
 from public, anon, authenticated;
grant execute on function public.activity_member_social_profile(uuid,uuid)
 to authenticated;

commit;
