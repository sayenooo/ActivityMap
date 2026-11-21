-- ActivityMap 18.0: private, server-owned favorite activities (no public access).
begin;
create table if not exists public.favorite_activities (
  owner_id uuid not null references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (owner_id, activity_id)
);
create index if not exists favorite_activities_owner_newest_idx
 on public.favorite_activities(owner_id,saved_at desc);
alter table public.favorite_activities enable row level security;
revoke all on public.favorite_activities from public,anon,authenticated;

create or replace function public.favorite_activities_list()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_owner uuid := (select auth.uid()); v_data jsonb;
begin
 if v_owner is null then raise exception 'Sign in required' using errcode='42501'; end if;
 select coalesce(jsonb_agg(f.activity_id order by f.saved_at desc),'[]'::jsonb)
 into v_data from public.favorite_activities f where f.owner_id=v_owner;
 return v_data;
end;
$$;

create or replace function public.favorite_activity_toggle(p_activity_id uuid)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_owner uuid := (select auth.uid()); v_deleted integer;
begin
 if v_owner is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if p_activity_id is null then
   raise exception 'Activity ID required' using errcode='22023';
 end if;
 -- Account-scoped advisory lock avoids concurrent duplicate toggles/quota races.
 perform pg_advisory_xact_lock(hashtextextended(v_owner::text,18018));
 delete from public.favorite_activities
 where owner_id=v_owner and activity_id=p_activity_id;
 get diagnostics v_deleted=row_count;
 if v_deleted>0 then
   return jsonb_build_object('activity_id',p_activity_id,'favorite',false);
 end if;
 -- Only currently public, active and unfinished activities can be favorited.
 -- Do not authorize a hidden or expired event based on its cached client data.
 if not exists(select 1 from public.activities a where a.id=p_activity_id
   and a.status='ACTIVE' and a.hidden_at is null and a.end_at>now()) then
   raise exception 'Activity is no longer available' using errcode='22023';
 end if;
 if (select count(*) from public.favorite_activities where owner_id=v_owner)>=100 then
   raise exception 'Favorite limit reached (100)' using errcode='22023';
 end if;
 insert into public.favorite_activities(owner_id,activity_id)
 values(v_owner,p_activity_id);
 return jsonb_build_object('activity_id',p_activity_id,'favorite',true);
end;
$$;

create or replace function public.favorite_activities_clear_unavailable()
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_owner uuid := (select auth.uid()); v_deleted integer;
begin
 if v_owner is null then raise exception 'Sign in required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_owner::text,18018));
 delete from public.favorite_activities f
 where f.owner_id=v_owner and not exists(
  select 1 from public.activities a where a.id=f.activity_id
  and a.status='ACTIVE' and a.hidden_at is null and a.end_at>now()
 );
 get diagnostics v_deleted=row_count;
 return jsonb_build_object('removed',v_deleted);
end;
$$;
revoke all on function public.favorite_activities_list() from public,anon,authenticated;
revoke all on function public.favorite_activity_toggle(uuid) from public,anon,authenticated;
revoke all on function public.favorite_activities_clear_unavailable() from public,anon,authenticated;
grant execute on function public.favorite_activities_list() to authenticated;
grant execute on function public.favorite_activity_toggle(uuid) to authenticated;
grant execute on function public.favorite_activities_clear_unavailable() to authenticated;
commit;
