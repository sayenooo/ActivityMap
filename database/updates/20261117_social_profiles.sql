-- Social 1.0: opt-in, activity-scoped biography. Private by default.
-- No follower counts, email/phone, global people search, or photo URLs.
begin;

create table if not exists public.social_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  bio text not null default '' check (char_length(bio) <= 160 and bio !~ '[[:cntrl:]]'),
  is_shared boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.social_profiles enable row level security;

revoke all on table public.social_profiles from public, anon, authenticated;
grant select, insert, update on table public.social_profiles to authenticated;

drop policy if exists social_profiles_read_self on public.social_profiles;
create policy social_profiles_read_self
  on public.social_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists social_profiles_insert_self on public.social_profiles;
create policy social_profiles_insert_self
  on public.social_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists social_profiles_update_self on public.social_profiles;
create policy social_profiles_update_self
  on public.social_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- SECURITY DEFINER is needed to view *another* member's voluntary bio
-- while keeping direct table reads limited to the owner's own record.
-- Explicit chat access + same-activity membership prevent user-ID enumeration.
create or replace function public.activity_member_social_profile(
  p_activity_id uuid, p_member_id uuid
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_bio text;
begin
  if (select auth.uid()) is null or p_member_id is null
     or not private.chat_readable(p_activity_id) then
    raise exception 'chat unavailable' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.activities a
    where a.id = p_activity_id and (
      a.organizer_id = p_member_id
      or exists (
        select 1 from public.participations p
        where p.activity_id = a.id and p.user_id = p_member_id
          and p.left_at is null
      )
    )
  ) then
    return null;
  end if;

  select sp.bio into v_bio
  from public.social_profiles sp
  where sp.user_id = p_member_id and sp.is_shared = true;

  if not found or v_bio is null or v_bio = '' then
    return null;
  end if;
  return jsonb_build_object('bio', v_bio);
end;
$$;

revoke all on function public.activity_member_social_profile(uuid,uuid)
  from public, anon, authenticated;
grant execute on function public.activity_member_social_profile(uuid,uuid)
  to authenticated;

commit;
