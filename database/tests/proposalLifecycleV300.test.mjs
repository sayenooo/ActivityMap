// Isolated PostgreSQL fixture, not live Supabase acceptance.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('proposal v300 lifecycle', async t=>{
  const db=new PGlite();
  const owner='00000000-0000-0000-0000-000000000001';
  const alice='00000000-0000-0000-0000-000000000002';
  const bob='00000000-0000-0000-0000-000000000003';
  const event='00000000-0000-0000-0000-000000000004';
  const sudo=async(sql)=>{await db.exec('reset role');await db.exec(sql);};
  const as=async(id,role='authenticated')=>{
    await db.exec('reset role; set role '+role);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);
  };
  const call=async(name)=>(await db.query('select public.'+name+'($1::uuid) as value',[event])).rows[0].value;
  try{
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema private;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated,anon;
      create table public.activities(id uuid primary key,organizer_id uuid not null,
        status text not null,hidden_at timestamptz,start_at timestamptz not null,end_at timestamptz not null,
        registration_open boolean not null,capacity integer);
      create table public.participations(user_id uuid,activity_id uuid,left_at timestamptz,
        joined_at timestamptz default now(),primary key(user_id,activity_id));
      create table public.chats(id uuid primary key,activity_id uuid unique);
      create function private.is_member(p_activity_id uuid) returns boolean
        language sql stable security definer set search_path='' as $$
        select exists(select 1 from public.participations p where p.activity_id=p_activity_id
          and p.user_id=auth.uid() and p.left_at is null) $$;
      alter table public.participations enable row level security;
      insert into public.activities values ('${event}','${owner}','ACTIVE',null,now()+interval '1 hour',now()+interval '2 hours',true,1);
      insert into public.chats values ('00000000-0000-0000-0000-000000000005','${event}');
    `);
    await db.exec(await readFile(new URL('../proposal/lifecycle_v300.sql',import.meta.url),'utf8'));
    await t.test('anonymous cannot join or read chat',async()=>{
      await as(null,'anon');
      await assert.rejects(call('join_activity'));
      await assert.rejects(call('chat_access'));
    });
    await t.test('join before start, no duplicates, capacity, joined chat access',async()=>{
      await as(alice);assert.equal((await call('join_activity')).joined,true);
      await assert.rejects(call('join_activity'),/already joined/);
      assert.equal((await call('chat_access')).status,'ACTIVE');
      await as(bob);await assert.rejects(call('join_activity'),/activity is full/);
      await assert.rejects(call('chat_access'),/chat unavailable/);
    });
    await t.test('leaving before start revokes chat; rejoin before start allowed',async()=>{
      await as(alice);assert.equal((await call('leave_activity')).left,true);
      await assert.rejects(call('chat_access'),/chat unavailable/);
      assert.equal((await call('join_activity')).joined,true);
    });
    await t.test('at/after start reject late join and voluntary leave',async()=>{
      await sudo(`update public.activities set start_at=now() where id='${event}';`);
      await as(bob);await assert.rejects(call('join_activity'),/registration is closed/);
      await as(alice);await assert.rejects(call('leave_activity'),/leaving is closed/);
      assert.equal((await call('chat_access')).status,'ACTIVE');
    });
    await t.test('chat closes at scheduled end for member and organizer',async()=>{
      await sudo(`update public.activities set start_at=now()-interval '1 hour',end_at=now() where id='${event}';`);
      for(const id of [alice,owner]){await as(id);await assert.rejects(call('chat_access'),/chat unavailable/);}
    });
    await t.test('cancelled or completed chat denies both roles before scheduled end',async()=>{
      for(const status of ['CANCELLED','COMPLETED']){
        await sudo(`update public.activities set status='${status}',end_at=now()+interval '2 hours' where id='${event}';`);
        for(const id of [alice,owner]){await as(id);await assert.rejects(call('chat_access'),/chat unavailable/);}
      }
    });
  }finally{await db.close();}
});
