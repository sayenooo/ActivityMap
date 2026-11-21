-- Social 8.0: private, rate-limited member reports. Run AFTER existing schema and Social 7.0.
-- Collection only; no automatic moderation or user-facing report listing.
begin;

create table if not exists public.member_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  activity_id uuid references public.activities(id) on delete set null,
  reason text not null check (reason in ('harassment','spam','unsafe','other')),
  details text not null default '' check (char_length(details) <= 500),
  created_at timestamptz not null default now(),
  constraint member_reports_no_self check (reporter_id <> reported_id)
);
create index if not exists member_reports_actor_recent_idx
  on public.member_reports(reporter_id,created_at desc);
create index if not exists member_reports_target_recent_idx
  on public.member_reports(reported_id,created_at desc);
alter table public.member_reports enable row level security;
-- No direct SELECT/INSERT/UPDATE/DELETE policy for app users.
revoke all on public.member_reports from public,anon,authenticated;

create or replace function public.member_report_submit(
  p_reported uuid, p_activity_id uuid, p_reason text, p_details text default ''
) returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_details text := btrim(coalesce(p_details,''));
begin
  if v_actor is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if p_reported is null or p_reported = v_actor or p_activity_id is null then
    raise exception 'choose another member in an activity' using errcode = '22023';
  end if;
  if p_reason is null or p_reason not in ('harassment','spam','unsafe','other') then
    raise exception 'invalid report reason' using errcode = '22023';
  end if;
  if char_length(v_details) > 500 or v_details ~ '[[:cntrl:]]' then
    raise exception 'invalid report details' using errcode = '22023';
  end if;

  -- Caller must have current read permission for this exact group chat.
  -- Target must be its organizer or current participant; no arbitrary ID lookup.
  if not private.chat_readable(p_activity_id)
     or not exists (
       select 1 from public.activities a where a.id = p_activity_id
         and (a.organizer_id = p_reported
           or exists (select 1 from public.participations p
                      where p.activity_id = a.id and p.user_id = p_reported and p.left_at is null))
     ) then
    raise exception 'report requires an accessible shared activity' using errcode = '42501';
  end if;

  -- Serialize per reporter so repeat submissions and quota resist races.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_actor::text, 8108));
  if exists (select 1 from public.member_reports r
      where r.reporter_id = v_actor and r.reported_id = p_reported
        and r.activity_id = p_activity_id and r.created_at > now() - interval '24 hours') then
    return jsonb_build_object('status','submitted');
  end if;
  if (select count(*) from public.member_reports r
      where r.reporter_id = v_actor and r.created_at > now() - interval '24 hours') >= 5 then
    raise exception 'daily report limit reached' using errcode = 'P0001';
  end if;

  insert into public.member_reports(reporter_id,reported_id,activity_id,reason,details)
    values(v_actor,p_reported,p_activity_id,p_reason,v_details);
  return jsonb_build_object('status','submitted');
end;
$$;
revoke all on function public.member_report_submit(uuid,uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.member_report_submit(uuid,uuid,text,text) to authenticated;
commit;
