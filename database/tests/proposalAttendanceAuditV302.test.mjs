// Isolated PostgreSQL fixture for review candidate; not live DB acceptance.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

test('v302 attendance audit, correction and duplicate protection',async t=>{
 const db=new PGlite();
 const owner='00000000-0000-0000-0000-000000000001';
 const member='00000000-0000-0000-0000-000000000002';
 const outsider='00000000-0000-0000-0000-000000000003';
 const event='00000000-0000-0000-0000-000000000004';
 const station='00000000-0000-0000-0000-000000000005';
 const as=async(id,role='authenticated')=>{
   await db.exec('reset role; set role '+role);
   await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id??'']);
 };
 const sudo=async(sql)=>{await db.exec('reset role');await db.exec(sql);};
 const call=async(name,args)=>(await db.query('select '+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as value',args)).rows[0].value;
 const correct=(revision,status,reason='Mistaken scan')=>call('public.correct_attendance_v302',[event,member,revision,status,reason]);
 const history=(before=null)=>call('public.attendance_history_v302',[event,member,before]);
 // Test-only trusted device path. Production uses hardware_check_in to
 // authorize the station and lock the activity before invoking record_arrival.
 const scan=async()=>{
   await db.exec('reset role');
   return call('private.record_arrival',[event,member,'RFID',station]);
 };
 try{
  await db.exec(`
   create role anon; create role authenticated;
   create schema auth; create schema private;
   create function auth.uid() returns uuid language sql stable as $$
     select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   grant usage on schema auth to authenticated,anon;
   create table public.activities(id uuid primary key,organizer_id uuid not null,
     status text not null,hidden_at timestamptz,start_at timestamptz not null,
     end_at timestamptz not null,attendance_enabled boolean not null,
     check_in_opens_at timestamptz,check_in_closes_at timestamptz);
   create table public.participations(user_id uuid,activity_id uuid,left_at timestamptz,
     attendance_status text not null default 'JOINED',checked_in_at timestamptz,
     check_in_method text,station_id uuid,confirmed_by uuid,primary key(user_id,activity_id));
   alter table public.participations enable row level security;
   create function private.is_organizer(p_activity_id uuid) returns boolean
     language sql stable security definer set search_path='' as $$
     select exists(select 1 from public.activities a where a.id=p_activity_id and a.organizer_id=auth.uid()) $$;
   insert into public.activities values ('${event}','${owner}','ACTIVE',null,
     now()+interval '5 minutes',now()+interval '1 hour',true,now()-interval '5 minutes',now()+interval '25 minutes');
   insert into public.participations(user_id,activity_id) values ('${member}','${event}');
  `);
  await db.exec(await readFile(new URL('../proposal/attendance_audit_v302.sql',import.meta.url),'utf8'));
  await t.test('v319 missing check-in boundaries fail closed',async()=>{
   for(const column of ['check_in_opens_at','check_in_closes_at']){
    await sudo(`update public.activities set ${column}=null where id='${event}'`);
    await assert.rejects(scan(),/check-in window is closed/);
    await as(owner);assert.equal((await history()).length,0);
    await sudo(`update public.activities set check_in_opens_at=now()-interval '5 minutes',
      check_in_closes_at=now()+interval '25 minutes' where id='${event}'`);
   }
  });
  await t.test('v319 expired window rejects a scan in an older transaction',async()=>{
   await sudo(`update public.activities set check_in_closes_at=clock_timestamp()+interval '1 second' where id='${event}'`);
   await db.exec('begin');
   try{
    await db.query('select pg_sleep(1.1)');
    await assert.rejects(scan(),/check-in window is closed/);
   }finally{await db.exec('rollback');}
   await as(owner);assert.equal((await history()).length,0);
   await sudo(`update public.activities set check_in_closes_at=now()+interval '25 minutes' where id='${event}'`);
  });
  await t.test('first RFID scan logged once; duplicate keeps original timestamp',async()=>{
   const first=await scan(),repeat=await scan();
   assert.equal(first.checked_in,true);
   assert.equal(first.duplicate,false);
   assert.equal(repeat.duplicate,true);
   assert.equal(first.checked_in_at,repeat.checked_in_at);
   await as(owner);const rows=await history();
   assert.equal(rows.length,1);
   assert.equal(rows[0].method,'RFID');
   assert.equal(rows[0].actor_id,null);
   assert.equal(rows[0].revision,1);
  });
  await t.test('member, stranger and anonymous cannot correct or read audit',async()=>{
   for(const id of [member,outsider]){
    await as(id);
    await assert.rejects(correct(1,'JOINED'),/owner required/);
    await assert.rejects(history(),/owner required/);
   }
   await as(null,'anon');await assert.rejects(correct(1,'JOINED'));await assert.rejects(history());
   await as(owner);await assert.rejects(db.query('select * from private.attendance_audit_v302'));
  });
  await t.test('reason required; correction records before/after, actor and revision',async()=>{
   await as(owner);
   await assert.rejects(correct(1,'JOINED','   '),/invalid correction/);
   const result=await correct(1,'JOINED');
   assert.equal(result.attendance_status,'JOINED');
   assert.equal(result.checked_in_at,null);
   assert.equal(result.attendance_revision,2);
   const rows=await history();
   assert.equal(rows.length,2);
   assert.equal(rows[0].actor_id,owner);
   assert.equal(rows[0].reason,'Mistaken scan');
   assert.equal(rows[0].previous_status,'CHECKED_IN');
   assert.equal(rows[0].new_status,'JOINED');
   assert.equal(rows[0].new_checked_in_at,null);
   assert.equal((await history(2)).length,1);
  });
  await t.test('stale retry cannot overwrite newer arrival',async()=>{
   assert.equal((await scan()).duplicate,false);
   await as(owner);await assert.rejects(correct(1,'JOINED'),/stale attendance revision/);
   assert.equal((await history()).length,3);
  });
  await t.test('reset after closure allowed; new check-in after closure rejected',async()=>{
   await sudo(`update public.activities set status='COMPLETED' where id='${event}'`);
   await as(owner);
   assert.equal((await correct(3,'JOINED')).attendance_revision,4);
   await assert.rejects(correct(4,'CHECKED_IN','Late confirmation'),/check-in window is closed/);
   assert.equal((await history()).length,4);
  });
  await t.test('manual correction to confirmed arrival records organizer and method',async()=>{
   await sudo(`update public.activities set status='ACTIVE' where id='${event}'`);
   await as(owner);
   const result=await correct(4,'CHECKED_IN','Organizer witnessed arrival');
   assert.equal(result.attendance_revision,5);
   const rows=await history();
   assert.equal(rows[0].method,'MANUAL');
   assert.equal(rows[0].actor_id,owner);
   assert.equal(rows[0].new_status,'CHECKED_IN');
   assert.equal(rows.length,5);
  });
 }finally{await db.close();}
});
