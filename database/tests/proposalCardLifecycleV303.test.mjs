// Isolated v303 SQL fixture: real constraints and RPCs, stub arrival recorder.
// Does not establish live Supabase, full v302 attendance or ESP32 acceptance.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';

test('v303 card and station lifecycle',async t=>{
 const db=new PGlite({extensions:{pgcrypto}});
 const owner='00000000-0000-0000-0000-000000000001';
 const alice='00000000-0000-0000-0000-000000000002';
 const bob='00000000-0000-0000-0000-000000000003';
 const station='00000000-0000-0000-0000-000000000004';
 const event='00000000-0000-0000-0000-000000000005';
 const key='test-device-key-with-more-than-32-characters';
 const card='AB12CD34';
 const as=async(id,role='authenticated')=>{
  await db.exec('reset role; set role '+role);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);
 };
 const call=async(name,args=[])=>(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args)).rows[0].value;
 let oldLink,newLink;
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema private; create schema extensions;
   create extension pgcrypto with schema extensions;
   create table auth.users(id uuid primary key);
   insert into auth.users values ('${owner}'),('${alice}'),('${bob}');
   create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   grant usage on schema auth to authenticated,anon;
   create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
     select auth.uid()='${owner}'::uuid $$;
   create table public.card_links(card_hash text primary key,user_id uuid not null references auth.users(id),
     enrolled_by uuid not null references auth.users(id),created_at timestamptz not null default now());
   create table public.activities(id uuid primary key, title text, status text, hidden_at timestamptz,
     start_at timestamptz,end_at timestamptz,attendance_enabled boolean,check_in_opens_at timestamptz,check_in_closes_at timestamptz);
   create table public.stations(id uuid primary key,label text,activity_id uuid references public.activities(id),
     enabled boolean not null,device_secret_hash text not null unique);
   create function private.station_for_key(p_key text) returns public.stations
     language plpgsql stable security definer set search_path='' as $$
     declare v_station public.stations%rowtype;
     begin select * into v_station from public.stations where enabled and
     device_secret_hash=encode(extensions.digest(p_key,'sha256'),'hex');
     if not found then raise exception 'device denied' using errcode='42501'; end if;
     return v_station; end $$;
   -- Stub deliberately isolates card authorization from attendance logic.
   create function private.record_arrival(p_activity_id uuid,p_user_id uuid,p_method text,p_station_id uuid)
     returns jsonb language sql as $$ select jsonb_build_object('checked_in',true,'user_id',p_user_id) $$;
   insert into public.activities values ('${event}','Demo','ACTIVE',null,now()+interval '5 minutes',now()+interval '1 hour',true,now()-interval '5 minutes',now()+interval '25 minutes');
   insert into public.stations values ('${station}','Station 01','${event}',true,encode(extensions.digest('${key}','sha256'),'hex'));
  `);
  await db.exec(await readFile(new URL('../proposal/rfid_card_lifecycle_v303.sql',import.meta.url),'utf8'));
  await t.test('only admin enrolls; unique active user and card',async()=>{
   await as(alice);await assert.rejects(call('enroll_card',[alice,card]),/administrator required/);
   await as(owner);oldLink=(await call('enroll_card',[alice,card])).link_id;
   assert.ok(oldLink);
   await assert.rejects(call('enroll_card',[alice,'AA11BB22']));
   await assert.rejects(call('enroll_card',[bob,card]),/card already linked/);
  });
  await t.test('card status scoped to owner and no direct UID/hash access',async()=>{
   await as(alice);const own=await call('my_card_v303');
   assert.equal(own.link_id,oldLink);assert.equal(own.linked,true);
   assert.equal(Object.hasOwn(own,'card_hash'),false);
   await assert.rejects(db.query('select * from public.card_links'));
   await as(bob);assert.equal((await call('my_card_v303')).linked,false);
   await assert.rejects(call('admin_card_v303',[alice]),/administrator required/);
   await assert.rejects(call('revoke_card_v303',[alice,oldLink]),/card owner or administrator required/);
  });
  await t.test('device check-in resolves active mapping; own unlink rejects later scans',async()=>{
   await as(null,'anon');
   assert.equal((await call('hardware_check_in',[event,key,card])).user_id,alice);
   await as(alice);assert.equal((await call('revoke_card_v303',[alice,oldLink])).revoked,true);
   assert.equal((await call('my_card_v303')).linked,false);
   await as(null,'anon');await assert.rejects(call('hardware_check_in',[event,key,card]),/unknown card/);
  });
  await t.test('supervised re-enrollment gives fresh link; stale revoke rejected',async()=>{
   await as(owner);newLink=(await call('enroll_card',[alice,card])).link_id;
   assert.notEqual(newLink,oldLink);
   await as(alice);await assert.rejects(call('revoke_card_v303',[alice,oldLink]),/card link no longer active/);
   assert.equal((await call('my_card_v303')).link_id,newLink);
   await as(owner);assert.equal((await call('revoke_card_v303',[alice,newLink])).revoked,true);
  });
  await t.test('v319 station RPC grants and invalid credentials',async()=>{
   await as(alice);
   await assert.rejects(call('hardware_assignment',[key]),/permission denied/);
   await assert.rejects(call('hardware_check_in',[event,key,card]),/permission denied/);
   await as(null,'anon');
   await assert.rejects(call('available_stations'),/permission denied/);
   await assert.rejects(call('hardware_check_in',[event,null,card]),/device denied/);
   await assert.rejects(call('hardware_check_in',[event,'invalid',card]),/device denied/);
   await assert.rejects(call('hardware_check_in',[null,key,card]),/stale assignment/);
  });
  await t.test('authenticated station poll records last seen; invalid key denied',async()=>{
   await as(null,'anon');
   await assert.rejects(call('hardware_assignment',['invalid']),/device denied/);
   assert.equal((await call('hardware_assignment',[key])).activity_id,event);
   await as(owner);const rows=await call('available_stations');
   assert.equal(rows[0].connection_status,'RECENTLY_SEEN');
   assert.ok(rows[0].last_seen);
   assert.equal(Object.hasOwn(rows[0],'device_secret_hash'),false);
  });
 }finally{await db.close();}
});
