-- Chat 13.0: private account-owned saved text snapshots, no attachment paths.
-- The client never supplies source text or sender. It identifies a message;
-- a JWT-scoped RPC validates current source access and copies the server text.
begin;
create table if not exists public.saved_messages (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 source_kind text not null check (source_kind in ('group','private')),
 source_message_id uuid not null,
 source_label text not null check (char_length(source_label) between 1 and 100),
 body text not null check (char_length(body) between 1 and 2000),
 source_sent_at timestamptz not null,
 saved_at timestamptz not null default now(),
 unique (owner_id,source_kind,source_message_id)
);
create index if not exists saved_messages_owner_recent_idx
 on public.saved_messages(owner_id,saved_at desc,id desc);
alter table public.saved_messages enable row level security;
revoke all on public.saved_messages from public,anon,authenticated;

create or replace function public.saved_messages_list()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_self uuid := (select auth.uid()); v_rows jsonb;
begin
 if v_self is null then
  raise exception 'sign in required' using errcode='42501';
 end if;
 select coalesce(jsonb_agg(
  jsonb_build_object('id',s.id,'source_kind',s.source_kind,
   'source_label',s.source_label,'body',s.body,
   'source_sent_at',s.source_sent_at,'saved_at',s.saved_at)
  order by s.saved_at desc,s.id desc),'[]'::jsonb)
 into v_rows
 from (select * from public.saved_messages where owner_id=v_self
   order by saved_at desc,id desc limit 200) s;
 return v_rows;
end;
$$;

create or replace function private.saved_message_ensure_room(p_owner uuid)
returns void language plpgsql volatile security definer set search_path=''
as $$
begin
 -- Serializes concurrent saves for the same account and caps storage at 200.
 perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 13013));
 if (select count(*) from public.saved_messages where owner_id=p_owner)>=200 then
   raise exception 'Saved messages limit reached (200)' using errcode='22023';
 end if;
end;
$$;

create or replace function public.saved_message_add_group(
 p_activity_id uuid,p_message_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_self uuid := (select auth.uid()); v_body text;
 v_label text; v_sent timestamptz; v_saved public.saved_messages%rowtype;
begin
 if v_self is null or not private.chat_readable(p_activity_id) then
   raise exception 'Group message is not accessible' using errcode='42501';
 end if;
 select m.content,left(coalesce(nullif(btrim(a.title),''),'Activity group'),100),
        m.sent_at into v_body,v_label,v_sent
 from public.messages m join public.chats c on c.id=m.chat_id
 join public.activities a on a.id=c.activity_id
 where c.activity_id=p_activity_id and m.id=p_message_id
   and m.deleted_at is null
   and not exists(select 1 from public.group_media gm where gm.message_id=m.id);
 if not found or v_body is null or char_length(btrim(v_body)) not between 1 and 2000 then
   raise exception 'This text message cannot be saved' using errcode='22023';
 end if;
 -- Avoid counting the same source twice against the quota. Lock before checking.
 perform pg_advisory_xact_lock(hashtextextended(v_self::text, 13013));
 select * into v_saved from public.saved_messages
  where owner_id=v_self and source_kind='group' and source_message_id=p_message_id;
 if found then
  return jsonb_build_object('id',v_saved.id,'already_saved',true);
 end if;
 if (select count(*) from public.saved_messages where owner_id=v_self)>=200 then
   raise exception 'Saved messages limit reached (200)' using errcode='22023';
 end if;
 insert into public.saved_messages
 (owner_id,source_kind,source_message_id,source_label,body,source_sent_at)
 values(v_self,'group',p_message_id,v_label,v_body,v_sent)
 returning * into v_saved;
 return jsonb_build_object('id',v_saved.id,'already_saved',false);
end;
$$;

create or replace function public.saved_message_add_direct(
 p_peer uuid,p_message_id uuid
) returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_self uuid := (select auth.uid()); v_body text;
 v_label text; v_sent timestamptz; v_saved public.saved_messages%rowtype;
begin
 if v_self is null or not private.dm_friend_access(p_peer) then
  raise exception 'Private conversation is not accessible' using errcode='42501';
 end if;
 select d.body,d.sent_at into v_body,v_sent
 from public.direct_messages d
 where d.id=p_message_id and d.user_low=least(v_self,p_peer)
   and d.user_high=greatest(v_self,p_peer) and d.deleted_at is null;
 if not found or v_body is null or char_length(btrim(v_body)) not between 1 and 2000 then
   raise exception 'This text message cannot be saved' using errcode='22023';
 end if;
 select left(coalesce(nullif(btrim(u.raw_user_meta_data->>'display_name'),''),
   'Private conversation'),100) into v_label
 from auth.users u where u.id=p_peer;
 v_label:=coalesce(v_label,'Private conversation');
 perform pg_advisory_xact_lock(hashtextextended(v_self::text, 13013));
 select * into v_saved from public.saved_messages
 where owner_id=v_self and source_kind='private' and source_message_id=p_message_id;
 if found then
  return jsonb_build_object('id',v_saved.id,'already_saved',true);
 end if;
 if (select count(*) from public.saved_messages where owner_id=v_self)>=200 then
   raise exception 'Saved messages limit reached (200)' using errcode='22023';
 end if;
 insert into public.saved_messages
 (owner_id,source_kind,source_message_id,source_label,body,source_sent_at)
 values(v_self,'private',p_message_id,v_label,v_body,v_sent)
 returning * into v_saved;
 return jsonb_build_object('id',v_saved.id,'already_saved',false);
end;
$$;

create or replace function public.saved_message_remove(p_saved_id uuid)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare v_self uuid := (select auth.uid()); v_removed integer;
begin
 if v_self is null then raise exception 'sign in required' using errcode='42501'; end if;
 delete from public.saved_messages
 where id=p_saved_id and owner_id=v_self;
 get diagnostics v_removed=row_count;
 return jsonb_build_object('removed',v_removed>0);
end;
$$;

-- Every exposed security-definer RPC is denied to anon by default,
-- and requires a JWT; the underlying table is never directly exposed.
revoke all on function public.saved_messages_list() from public,anon,authenticated;
revoke all on function public.saved_message_add_group(uuid,uuid) from public,anon,authenticated;
revoke all on function public.saved_message_add_direct(uuid,uuid) from public,anon,authenticated;
revoke all on function public.saved_message_remove(uuid) from public,anon,authenticated;
revoke all on function private.saved_message_ensure_room(uuid) from public,anon,authenticated;
grant execute on function public.saved_messages_list() to authenticated;
grant execute on function public.saved_message_add_group(uuid,uuid) to authenticated;
grant execute on function public.saved_message_add_direct(uuid,uuid) to authenticated;
grant execute on function public.saved_message_remove(uuid) to authenticated;
commit;
