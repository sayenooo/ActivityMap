-- Add username sign-in to an ActivityMap database AFTER database/schema.sql.
-- Source-of-truth for deployments; the November 16 pilot already has these
-- objects and must NOT reapply this migration. Never commit a lookup secret.
begin;

create table public.account_usernames (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  created_at timestamptz not null default now()
);
create table private.username_lookup_keys (
  id boolean primary key default true check (id is true),
  sha256_hex text not null check (sha256_hex ~ '^[0-9a-f]{64}$')
);

alter table public.account_usernames enable row level security;
alter table private.username_lookup_keys enable row level security;
revoke all on public.account_usernames from public, anon, authenticated;
revoke all on private.username_lookup_keys from public, anon, authenticated;
-- There are intentionally no direct client-facing RLS policies. All access
-- to usernames is through the narrowly scoped SECURITY DEFINER functions.

create function public.my_username() returns text
language sql stable security definer set search_path = '' as $$
  select username from public.account_usernames where user_id = auth.uid()
$$;

create function public.claim_username(p_username text) returns text
language plpgsql security definer set search_path = '' as $$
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

create function private.record_signup_username() returns trigger
language plpgsql security definer set search_path = '' as $$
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

create trigger activitymap_signup_username
after insert on auth.users for each row execute function private.record_signup_username();

create function public.login_email_for_username(p_username text, p_secret text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_email text;
begin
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

revoke all on function public.my_username(), public.claim_username(text),
  public.login_email_for_username(text,text) from public, anon, authenticated;
grant execute on function public.my_username(), public.claim_username(text)
  to authenticated;
-- Anonymous calls without the backend-held secret must always fail.
grant execute on function public.login_email_for_username(text,text) to anon;
revoke all on function private.record_signup_username()
  from public, anon, authenticated;
commit;
