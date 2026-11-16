-- Usernames are unique public handles; email stays private.
-- Backend-only username resolver is gated by a separate high-entropy secret.
begin;
create table if not exists public.account_usernames (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  created_at timestamptz not null default now()
);
alter table public.account_usernames enable row level security;
revoke all on public.account_usernames from public, anon, authenticated;

create table if not exists private.username_lookup_keys (
  id boolean primary key default true check (id),
  sha256_hex text not null check (sha256_hex ~ '^[0-9a-f]{64}$')
);
revoke all on private.username_lookup_keys from public, anon, authenticated;

create or replace function private.record_signup_username()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  v_name := lower(btrim(coalesce(new.raw_user_meta_data->>'username', '')));
  if v_name <> '' then
    if v_name !~ '^[a-z][a-z0-9_]{2,29}$' then
      raise exception 'invalid username' using errcode = '23514';
    end if;
    insert into public.account_usernames(user_id, username) values (new.id, v_name);
  end if;
  return new;
end $$;

drop trigger if exists activitymap_signup_username on auth.users;
create trigger activitymap_signup_username after insert on auth.users
for each row execute function private.record_signup_username();

create or replace function public.claim_username(p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_name text := lower(btrim(coalesce(p_username, '')));
begin
  if auth.uid() is null then
    raise exception 'sign in required' using errcode = '42501';
  end if;
  if v_name !~ '^[a-z][a-z0-9_]{2,29}$' then
    raise exception 'invalid username' using errcode = '23514';
  end if;
  insert into public.account_usernames(user_id, username)
    values (auth.uid(), v_name)
    on conflict (user_id) do update set username = excluded.username;
  return v_name;
end $$;

create or replace function public.my_username()
returns text language sql stable security definer set search_path = '' as $$
  select username from public.account_usernames where user_id = auth.uid()
$$;

create or replace function public.login_email_for_username(
  p_username text, p_secret text
) returns text language plpgsql stable security definer set search_path = '' as $$
declare v_email text;
begin
  -- Do not expose auth.users.email through the public PostgREST API.
  if p_secret is null or length(p_secret) <> 64 or not exists(
    select 1 from private.username_lookup_keys
    where id is true
      and sha256_hex = encode(extensions.digest(p_secret, 'sha256'), 'hex')
  ) then
    raise exception 'unauthorized lookup' using errcode = '42501';
  end if;
  select u.email into v_email
  from public.account_usernames h join auth.users u on u.id = h.user_id
  where h.username = lower(btrim(coalesce(p_username, '')))
  limit 1;
  return v_email;
end $$;

revoke all on function public.claim_username(text), public.my_username(),
  public.login_email_for_username(text,text) from public, anon, authenticated;
grant execute on function public.claim_username(text), public.my_username() to authenticated;
-- PostgREST can call this only with the separate server-side secret.
-- Do NOT add it to EXPO_PUBLIC variables, app.json, repository, or mobile code.
grant execute on function public.login_email_for_username(text,text) to anon;
commit;