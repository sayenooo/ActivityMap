// Disposable PostgreSQL integration: core baseline + all three review candidates.
 // Does not emulate the full deployed Supabase schema, storage or hardware.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';

test('v323 core baseline and proposal candidates compose without stubbed arrival logic',async t=>{
 const db=new PGlite({extensions:{pgcrypto}});
 const owner='00000000-0000-0000-0000-000000000001';
 const member='00000000-0000-0000-0000-000000000002';
 const outsider='00000000-0000-0000-0000-000000000003';
 const admin='00000000-0000-0000-0000-000000000004';
 const station='00000000-0000-0000-0000-000000000005';
 const key='isolated-test-station-key-not-a-real-secret';
 const uid='AB12CD34';
 const as=async(id,role='authenticated')=>{
  await db.exec('reset role; set role '+role);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({user_metadata:{display_name:'Fixture'}})]);
 };
 const sudo=async sql=>{await db.exec('reset role');return db.exec(sql);};
 const call=async(name,args=[])=>(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args)).rows[0].value;
 const load=async path=>db.exec(await readFile(new URL(path,import.meta.url),'utf8'));
 let event,card,firstMessage;
 try{
  await db.exec(`
   create role anon; create role authenticated; create schema auth;
   create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb not null default '{}'::jsonb);
   create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
   grant usage on schema auth to anon,authenticated;
   grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
  `);
  await load('../schema.sql');
  await load('../updates/20261117_chat_replies.sql');
  for(const path of ['lifecycle_v300','attendance_audit_v302','rfid_card_lifecycle_v303'])await load('../proposal/'+path+'.sql');
  await sudo(`insert into auth.users(id) values ('${owner}'),('${member}'),('${outsider}'),('${admin}');
   insert into private.admins values ('${admin}');
   insert into public.stations(id,label,device_secret_hash) values ('${station}','Test station',encode(extensions.digest('${key}','sha256'),'hex'));`);
  const now=Date.now(),iso=minutes=>new Date(now+minutes*60000).toISOString();
  await as(owner);
  event=await call('save_activity',[null,{title:'Integration fixture',description:'',category:'Workshop',latitude:37,longitude:127,location_name:'Fixture',start_at:iso(5),end_at:iso(65),capacity:1,registration_open:true,attendance_enabled:true,check_in_opens_at:iso(-10),check_in_closes_at:iso(35)}]);
  assert.ok(event.id);
  await t.test('join, capacity, group messages, replies and nonmember RLS',async()=>{
   await as(member);assert.equal((await call('join_activity',[event.id])).joined,true);
   assert.equal((await call('chat_access',[event.id])).status,'ACTIVE');
   firstMessage=await call('send_message',[event.id,'Hello']);
   assert.ok(firstMessage.id);
   assert.equal((await call('send_message_reply',[event.id,'Reply',firstMessage.id])).reply_to_id,firstMessage.id);
   await as(outsider);await assert.rejects(call('join_activity',[event.id]),/activity is full/);
   await assert.rejects(call('chat_access',[event.id]),/chat unavailable/);
   await assert.rejects(call('send_message',[event.id,'Denied']));
   assert.equal((await db.query('select id from public.messages')).rows.length,0);
   await as(member);assert.equal((await call('leave_activity',[event.id])).left,true);
   await assert.rejects(call('chat_access',[event.id]),/chat unavailable/);
   assert.equal((await db.query('select id from public.messages')).rows.length,0);
   assert.equal((await call('join_activity',[event.id])).joined,true);
  });
  await t.test('real RFID arrival is audited once; owner correction preserves revision',async()=>{
   await as(owner);await call('assign_station',[station,event.id]);
   await as(admin);card=await call('enroll_card',[member,uid]);assert.ok(card.link_id);
   await as(null,'anon');
   const scan=await call('hardware_check_in',[event.id,key,uid]);
   assert.equal(scan.duplicate,false);assert.equal(scan.method,'RFID');
   assert.equal((await call('hardware_check_in',[event.id,key,uid])).duplicate,true);
   await as(owner);
   let rows=await call('attendance_history_v302',[event.id,member,null]);
   assert.equal(rows.length,1);assert.equal(rows[0].revision,1);
   assert.equal((await call('correct_attendance_v302',[event.id,member,1,'JOINED','Fixture correction'])).attendance_revision,2);
   await assert.rejects(call('correct_attendance_v302',[event.id,member,1,'CHECKED_IN','Stale correction']),/stale attendance revision/);
   await call('manual_check_in',[event.id,member]);
   rows=await call('attendance_history_v302',[event.id,member,null]);
   assert.deepEqual(rows.map(row=>row.revision),[3,2,1]);
   assert.equal(rows[0].method,'MANUAL');
   await as(member);await assert.rejects(call('attendance_history_v302',[event.id,member,null]),/owner required/);
   await assert.rejects(db.query('select * from private.attendance_audit_v302'));
  });
  await t.test('revocation blocks real device scans and terminal state closes chat',async()=>{
   await as(member);assert.equal((await call('revoke_card_v303',[member,card.link_id])).revoked,true);
   await as(null,'anon');await assert.rejects(call('hardware_check_in',[event.id,key,uid]),/unknown card/);
   await as(owner);await call('set_activity_state',[event.id,'CANCELLED']);
   for(const user of [member,owner]){
    await as(user);await assert.rejects(call('chat_access',[event.id]),/chat unavailable/);
    await assert.rejects(call('send_message',[event.id,'Closed']));
    await assert.rejects(call('send_message_reply',[event.id,'Closed reply',firstMessage.id]));
    assert.equal((await db.query('select id from public.messages')).rows.length,0);
   }
   await as(owner);assert.equal((await call('attendance_history_v302',[event.id,member,null])).length,3);
  });
 }finally{await db.close();}
});
