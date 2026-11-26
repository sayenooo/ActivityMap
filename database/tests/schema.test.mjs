// Runs real PostgreSQL rules/RLS in PGlite with minimal Supabase Auth stand-ins.
// This does not emulate Supabase Auth HTTP, PostgREST, network or board behavior.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const owner = '00000000-0000-0000-0000-000000000001';
const alice = '00000000-0000-0000-0000-000000000002';
const bob = '00000000-0000-0000-0000-000000000003';
const admin = '00000000-0000-0000-0000-000000000004';
const station = '00000000-0000-0000-0000-000000000005';
const key = 'test-device-key-with-more-than-32-characters';
const card = 'AB12CD34';
// Use one clock instant: separate Date.now() calls can push a nominal +30m
// check-in close a few milliseconds past PostgreSQL's strict boundary.
const referenceNow = Date.now();
const iso = offset => new Date(referenceNow + offset * 60_000).toISOString();
const details = extra => ({ title:'Campus workshop', description:'Demo', category:'Workshop',
  latitude:37.5503, longitude:127.0731, location_name:'Campus', start_at:iso(10), end_at:iso(120),
  capacity:2, attendance_enabled:true, registration_open:true, check_in_opens_at:iso(-5), check_in_closes_at:iso(40), ...extra });

test('attendance fixture uses exact 15-before and 30-after timestamps', () => {
  const event = details();
  const start = Date.parse(event.start_at);
  assert.equal(start - Date.parse(event.check_in_opens_at), 15 * 60_000);
  assert.equal(Date.parse(event.check_in_closes_at) - start, 30 * 60_000);
  assert.ok(Date.parse(event.end_at) > Date.parse(event.check_in_closes_at));
});

test('proposal rules and database access', async t => {
  const db = new PGlite({extensions:{pgcrypto}});
  const sudo = async sql => { await db.exec('reset role'); return db.exec(sql); };
  const as = async (id, role='authenticated') => {
    await db.exec(`reset role; set role ${role};`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id ?? '']);
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({
      user_metadata: { display_name: id === alice ? 'Alice' : id === bob ? 'Bob' : id === owner ? 'Organizer' : '' },
    })]);
  };
  const call = async (name,args=[]) => (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`,args)).rows[0].value;
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}'::jsonb);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      grant usage on schema auth to anon,authenticated;
      grant execute on function auth.uid(), auth.jwt() to anon,authenticated;`);
    await db.exec(await readFile(new URL('../schema.sql', import.meta.url),'utf8'));
    await db.exec(`insert into auth.users(id) values ('${owner}'),('${alice}'),('${bob}'),('${admin}');
      insert into private.admins values ('${admin}');
      insert into public.stations(id,label,device_secret_hash) values ('${station}','Station 01',encode(extensions.digest('${key}','sha256'),'hex'));`);
    await as(owner);
    const event = await call('save_activity',[null,details()]);
    const second = await call('save_activity',[null,details({title:'Second activity'})]);

    await t.test('fresh username schema keeps account ownership and private lookup', async () => {
      await as(alice);
      assert.equal(await call('claim_username',['alice_01']),'alice_01');
      assert.equal(await call('my_username'),'alice_01');
      await assert.rejects(db.query('select * from public.account_usernames'));
      await as(bob);
      assert.equal(await call('my_username'),null);
      await assert.rejects(call('claim_username',['alice_01']));
      await as(null,'anon');
      await assert.rejects(call('claim_username',['anon_01']));
      await assert.rejects(call('login_email_for_username',['alice_01','invalid']),/unauthorized lookup/);
      await as(owner);
    });
    await t.test('publication and rescheduling enforce 14 days', async () => {
      await assert.rejects(call('save_activity',[null,details({start_at:iso(15*24*60),end_at:iso(16*24*60)})]));
      await assert.rejects(call('save_activity',[event.id,details({start_at:iso(-60)})]));
      const result = await db.query(`select public.save_activity(null,$1::jsonb || jsonb_build_object('start_at',now()+interval '14 days','end_at',now()+interval '15 days')) as event`,[details({attendance_enabled:false,check_in_opens_at:null,check_in_closes_at:null})]);
      assert.ok(result.rows[0].event.id);
    });
    await t.test('check-in setup cannot start more than 15 minutes early or close more than 30 minutes late', async () => {
      await as(owner);
      await assert.rejects(call('save_activity',[null,details({check_in_opens_at:iso(-16)})]));
      await assert.rejects(call('save_activity',[null,details({check_in_closes_at:iso(41)})]));
      const valid = await call('save_activity',[null,details({title:'Valid attendance window'})]);
      assert.ok(valid.id);
    });
    await t.test('manual arrival is rejected before the -15 minute boundary and after +30 minutes', async () => {
      await as(owner);
      const early = await call('save_activity',[null,details({
        title:'Before check-in opens', start_at:iso(60), end_at:iso(120),
        check_in_opens_at:iso(45), check_in_closes_at:iso(90),
      })]);
      await assert.rejects(call('manual_check_in',[early.id,alice]),
        /check-in window is closed/);

      // Existing ACTIVE event with a finished check-in window, but end in
      // the future; confirmation must still fail rather than use end_at.
      const late = await call('save_activity',[null,details({title:'After check-in closes'})]);
      await sudo(`update public.activities set
        start_at=now()-interval '35 minutes',
        end_at=now()+interval '40 minutes',
        check_in_opens_at=now()-interval '45 minutes',
        check_in_closes_at=now()-interval '5 minutes'
        where id='${late.id}'`);
      await as(owner);
      await assert.rejects(call('manual_check_in',[late.id,alice]),
        /check-in window is closed/);
    });
    await t.test('join permits an event already in progress and blocks duplicates/capacity', async () => {
      await sudo(`update public.activities set start_at=now()-interval '10 minutes',
        check_in_opens_at=now()-interval '15 minutes', check_in_closes_at=now()+interval '15 minutes' where id='${event.id}'`);
      await as(alice); assert.equal((await call('join_activity',[event.id])).joined,true);
      await assert.rejects(call('join_activity',[event.id]));
      await as(bob); await call('join_activity',[event.id]);
      await as(admin); await assert.rejects(call('join_activity',[event.id]));
      await as(owner); await assert.rejects(call('save_activity',[event.id,details({capacity:1})]));
    });
    await t.test('editing a started event preserves an unchanged PostgreSQL microsecond start', async () => {
      await as(owner);
      const stored = await db.query(
        'select to_jsonb(a) as details from public.activities a where a.id=$1',
        [event.id],
      );
      const exact = stored.rows[0].details;
      // This event already started in the join test above. A title-only edit
      // must not trigger the 14-day rescheduling rule.
      const changed = await call('save_activity', [
        event.id, { ...exact, title: 'Updated while event is in progress' },
      ]);
      assert.equal(changed.title, 'Updated while event is in progress');
      assert.equal(changed.start_at, exact.start_at);
      assert.equal(changed.end_at, exact.end_at);
    });
    await t.test('only owner assigns a station; an active assignment cannot be stolen', async () => {
      await as(bob); await assert.rejects(call('assign_station',[station,event.id]));
      await as(owner); await call('assign_station',[station,event.id]);
      await assert.rejects(call('assign_station',[station,second.id]));
    });
    await t.test('card links and device secrets are private; admin enrolls a card', async () => {
      await as(alice); await assert.rejects(call('enroll_card',[alice,card]));
      await assert.rejects(db.query('select * from public.card_links'));
      await assert.rejects(db.query('select * from public.stations'));
      await assert.rejects(db.query('update public.participations set attendance_status=\'CHECKED_IN\''));
      await as(admin); await call('enroll_card',[alice,card]);
      await assert.rejects(call('enroll_card',[bob,card]));
    });
    await t.test('device authentication, assignment and duplicate scans', async () => {
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[event.id,'wrong',card]));
      await assert.rejects(call('hardware_check_in',[second.id,key,card]));
      await assert.rejects(call('hardware_check_in',[event.id,key,'00000000']));
      const assignment = await call('hardware_assignment',[key]);
      assert.equal(assignment.activity_id,event.id); assert.equal(assignment.check_in_open,true);
      const first = await call('hardware_check_in',[event.id,key,card.toLowerCase()]);
      const repeat = await call('hardware_check_in',[event.id,key,card]);
      assert.equal(first.checked_in,true); assert.equal(first.duplicate,false);
      assert.equal(repeat.duplicate,true); assert.equal(repeat.checked_in_at,first.checked_in_at);
    });
    await t.test('leaving removes chat access while preserving recorded attendance', async () => {
      await as(alice);
      const sent = await call('send_message',[event.id,'See you there']);
      assert.equal(sent.sender_name,'Alice', 'sender nickname must be snapshotted from JWT user metadata');
      await as(admin);
      await assert.rejects(call('send_message',[event.id,'Not a member']));
      await as(alice);
      const chat = await call('chat_access',[event.id]); assert.equal(chat.status,'ACTIVE');
      await call('leave_activity',[event.id]);
      await assert.rejects(call('chat_access',[event.id]));
      const rows = (await db.query('select * from public.participations')).rows;
      assert.equal(rows.length,1); assert.equal(rows[0].attendance_status,'CHECKED_IN'); assert.ok(rows[0].left_at);
      assert.equal((await db.query('select * from public.messages')).rows.length,0);
      await as(null,'anon'); await assert.rejects(call('hardware_check_in',[event.id,key,card]));
      await as(alice); await call('join_activity',[event.id]);
      assert.equal((await db.query('select attendance_status from public.participations')).rows[0].attendance_status,'CHECKED_IN');
    });
    await t.test('only organizer can read the full list or record manual arrival', async () => {
      await as(alice); await assert.rejects(call('activity_attendance',[event.id]));
      await assert.rejects(call('manual_check_in',[event.id,bob]));
      await as(owner); assert.equal((await call('manual_check_in',[event.id,bob])).method,'MANUAL');
      assert.equal((await call('activity_attendance',[event.id])).length,2);
    });
    await t.test('cancelled chat is read-only for 20 hours; cancellation closes check-in', async () => {
      await as(owner); await call('set_activity_state',[event.id,'CANCELLED']);
      await as(alice); assert.equal((await call('chat_access',[event.id])).status,'READ_ONLY');
      await assert.rejects(call('send_message',[event.id,'Late message']));
      await as(null,'anon'); await assert.rejects(call('hardware_check_in',[event.id,key,card]));
      await sudo(`update public.activities set cancelled_at=now()-interval '19 hours' where id='${event.id}'`);
      await as(alice);
      const stillReadable = await call('chat_access',[event.id]);
      assert.equal(stillReadable.status,'READ_ONLY');
      assert.ok(Date.parse(stillReadable.closes_at) > Date.now());
      await sudo(`update public.activities set cancelled_at=now()-interval '21 hours' where id='${event.id}'`);
      await as(alice); await assert.rejects(call('chat_access',[event.id]));
      assert.equal((await db.query('select * from public.messages')).rows.length,0);
    });
    await t.test('station reuse accepts only the new activity', async () => {
      await as(owner); await call('assign_station',[station,second.id]);
      await as(alice); await call('join_activity',[second.id]);
      await as(null,'anon'); await assert.rejects(call('hardware_check_in',[event.id,key,card]));
      assert.equal((await call('hardware_check_in',[second.id,key,card])).checked_in,true);
    });
    await t.test('early completion keeps chat until scheduled end plus 20 hours', async () => {
      await as(owner); await call('set_activity_state',[second.id,'COMPLETED']);
      await as(alice); assert.equal((await call('chat_access',[second.id])).status,'ACTIVE');
      await call('send_message',[second.id,'Thanks!']);
      await sudo(`update public.activities set end_at=now()-interval '19 hours',start_at=now()-interval '20 hours',
        check_in_opens_at=now()-interval '20 hours 10 minutes',check_in_closes_at=now()-interval '19 hours 30 minutes' where id='${second.id}'`);
      await as(alice);
      assert.equal((await call('chat_access',[second.id])).status,'ACTIVE');
      await sudo(`update public.activities set end_at=now()-interval '21 hours',start_at=now()-interval '22 hours',
        check_in_opens_at=now()-interval '22 hours 10 minutes',check_in_closes_at=now()-interval '21 hours 30 minutes' where id='${second.id}'`);
      await as(alice); await assert.rejects(call('chat_access',[second.id]));
    });
    await t.test('moderation requires admin and hides discovery', async () => {
      await as(alice); await assert.rejects(call('hide_activity',[event.id]));
      await as(admin); await call('hide_activity',[event.id]);
      assert.equal((await db.query('select * from public.activities where id=$1',[event.id])).rows.length,0);
    });
  } finally { await db.close(); }
});
