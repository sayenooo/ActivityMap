// Isolated migration rehearsal; never connects to a live Supabase project.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';

test('username migration preserves pre-existing identity and business rows',async()=>{
 const db=new PGlite({extensions:{pgcrypto}});
 const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002',c='00000000-0000-0000-0000-000000000003';
 const secret='ab'.repeat(32);
 const as=async(role,id='')=>{
  await db.exec('reset role; set role '+role);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
 };
 const scalar=async(sql,args=[])=>(await db.query(sql,args)).rows[0].value;
 try{
  await db.exec(`create role anon; create role authenticated;
   create schema auth; create schema private; create schema extensions;
   create extension pgcrypto with schema extensions;
   create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb not null default '{}'::jsonb);
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   grant usage on schema auth to anon,authenticated;
   grant execute on function auth.uid() to anon,authenticated;
   create table private.admins(user_id uuid primary key references auth.users(id));
   create table public.activities(id integer primary key,organizer_id uuid references auth.users(id));
   create table public.chats(id integer primary key,activity_id integer references public.activities(id));
   create table public.participations(user_id uuid references auth.users(id),activity_id integer references public.activities(id));
   insert into auth.users(id,email) values ('${a}','a@example.invalid'),('${b}','b@example.invalid');
   insert into private.admins values ('${a}');
   insert into public.activities values (1,'${a}'),(2,'${a}');
   insert into public.chats values (1,1),(2,2);
   insert into public.participations values ('${b}',1);`);
  const snapshot=()=>scalar(`select jsonb_build_object('users',(select jsonb_agg(u order by id) from auth.users u),
    'admins',(select jsonb_agg(x order by user_id) from private.admins x),
    'activities',(select jsonb_agg(x order by id) from public.activities x),
    'chats',(select jsonb_agg(x order by id) from public.chats x),
    'participations',(select jsonb_agg(x order by user_id,activity_id) from public.participations x)) as value`);
  const before=await snapshot();
  await db.exec(await readFile(new URL('../updates/username_login.sql',import.meta.url),'utf8'));
  assert.deepEqual(await snapshot(),before);
  assert.equal(await scalar("select relrowsecurity as value from pg_class where oid='public.account_usernames'::regclass"),true);
  await as('authenticated',a);
  assert.equal(await scalar('select public.my_username() as value'),null);
  assert.equal(await scalar("select public.claim_username('alpha_01') as value"),'alpha_01');
  assert.equal(await scalar('select public.my_username() as value'),'alpha_01');
  await assert.rejects(db.query('select * from public.account_usernames'),/permission denied/);
  await as('authenticated',b);
  assert.equal(await scalar('select public.my_username() as value'),null);
  await assert.rejects(db.query("select public.claim_username('alpha_01')"));
  await as('anon');
  await assert.rejects(db.query('select public.my_username()'),/permission denied/);
  await assert.rejects(db.query("select public.claim_username('guest_01')"),/permission denied/);
  await assert.rejects(db.query("select public.login_email_for_username('alpha_01','invalid')"),/unauthorized lookup/);
  await db.exec('reset role');
  await db.query("insert into private.username_lookup_keys(id,sha256_hex) values(true,encode(extensions.digest($1::text,'sha256'),'hex'))",[secret]);
  await as('anon');
  assert.equal(await scalar("select public.login_email_for_username('alpha_01',$1) as value",[secret]),'a@example.invalid');
  await db.exec('reset role');
  assert.deepEqual(await snapshot(),before);
  await db.query("insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3::jsonb)",[c,'c@example.invalid',JSON.stringify({username:'charlie_01'})]);
  await as('authenticated',c);
  assert.equal(await scalar('select public.my_username() as value'),'charlie_01');
 }finally{await db.close();}
});
