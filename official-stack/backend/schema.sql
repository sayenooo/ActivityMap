-- PROPOSAL PROTOTYPE, NOT YET APPLIED TO A SUPABASE PROJECT.
-- Review with database/security owners; test RLS and race conditions before use.
-- Authentication identities are provided by auth.users (Supabase Auth).
create extension if not exists pgcrypto;

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id),
  title text not null,
  description text not null default '',
  category text not null,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  location_name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  capacity integer check(capacity is null or capacity > 0),
  status text not null default 'ACTIVE' check(status in ('ACTIVE','COMPLETED','CANCELLED')),
  created_at timestamptz not null default now(),
  check(end_at > start_at)
);

create table if not exists public.categories (
  name text primary key
);

create table if not exists public.participations (
  user_id uuid not null references auth.users(id),
  activity_id uuid not null references public.activities(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(user_id,activity_id)
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null unique references public.activities(id) on delete cascade,
  status text not null default 'ACTIVE' check(status in ('ACTIVE','CLOSED')),
  scheduled_close_at timestamptz,
  closed_at timestamptz
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id),
  sender_id uuid not null references auth.users(id),
  content text not null check(length(content) between 1 and 3000),
  sent_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id),
  activity_id uuid not null references public.activities(id),
  reason text not null,
  status text not null default 'OPEN',
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_status_time on public.activities(status, end_at);
create index if not exists idx_messages_chat_time on public.messages(chat_id, sent_at);

alter table public.activities enable row level security;
alter table public.categories enable row level security;
alter table public.participations enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

create policy "public can discover activities" on public.activities
  for select to anon, authenticated using (status = 'ACTIVE');
create policy "organizer may create activity" on public.activities
  for insert to authenticated with check (organizer_id = auth.uid());
create policy "organizer may edit activity" on public.activities
  for update to authenticated using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
create policy "read categories" on public.categories
  for select to anon, authenticated using (true);
create policy "own participation reads" on public.participations
  for select to authenticated using (user_id = auth.uid());
create policy "own participation leave" on public.participations
  for delete to authenticated using (user_id = auth.uid());
create policy "chat access for participants" on public.chats
  for select to authenticated using (
    exists (
      select 1 from public.participations p
      where p.activity_id = chats.activity_id and p.user_id = auth.uid()
    )
  );
create policy "message read for participants" on public.messages
  for select to authenticated using (
    exists (
      select 1 from public.chats c
      join public.participations p on p.activity_id = c.activity_id
      where c.id = messages.chat_id and p.user_id = auth.uid()
    )
  );
create policy "message create for active chat participants" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid() and exists (
      select 1 from public.chats c
      join public.activities a on a.id = c.activity_id
      join public.participations p on p.activity_id = a.id
      where c.id = messages.chat_id and p.user_id = auth.uid()
        and c.status = 'ACTIVE'
        and a.status <> 'CANCELLED'
        and now() < coalesce(c.scheduled_close_at, a.end_at + interval '24 hours')
    )
  );
create policy "own reports" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());

-- Atomic Join procedure: lock the activity row so capacity checks cannot race.
create or replace function public.join_activity(p_activity_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_act public.activities%rowtype;
  v_count integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into v_act from public.activities where id = p_activity_id for update;
  if not found or v_act.status <> 'ACTIVE' or v_act.end_at <= now() then
    raise exception 'activity not joinable';
  end if;
  if exists (select 1 from public.participations where user_id = auth.uid() and activity_id = p_activity_id) then
    raise exception 'already joined';
  end if;
  select count(*) into v_count from public.participations where activity_id = p_activity_id;
  if v_act.capacity is not null and v_count >= v_act.capacity then
    raise exception 'activity full';
  end if;
  insert into public.participations(user_id,activity_id) values (auth.uid(),p_activity_id);
end $$;
revoke all on function public.join_activity(uuid) from public, anon;
grant execute on function public.join_activity(uuid) to authenticated;

-- One chat per activity. RLS-protected actions still go via authorized backend.
create or replace function public.create_activity_chat()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.chats(activity_id) values(new.id);
  return new;
end $$;
create trigger activity_chat_on_insert
after insert on public.activities
for each row execute function public.create_activity_chat();

-- TODO: scheduled completion/closure, cancellation and admin moderation jobs,
-- RLS tests, FK cascade policy review, exact auth flows and deploy migration procedure.
