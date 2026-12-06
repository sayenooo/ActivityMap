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
const newCard = '04A1B2C3D4E5F6';
const ownerCard = 'CAFE0001';
const schemaUrl = new URL('../schema.sql', import.meta.url);
const migrationUrl = new URL('../migrations/20261203_station_modes.sql', import.meta.url);
const installAuthStubs = db => db.exec(`create role anon; create role authenticated; create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid(), auth.jwt() to anon,authenticated;`);
// Source text of a function definition, from `create` to the closing `$$`.
const fnSource = (sql, name) => {
  const start = sql.search(new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+${name.replace('.', '\\.')}\\s*\\(`, 'i'));
  assert.ok(start >= 0, `${name} is not defined`);
  const open = sql.indexOf('$$', start);
  const close = sql.indexOf('$$', open + 2);
  assert.ok(open > start && close > open, `${name} has no $$ body`);
  return sql.slice(start, close + 2);
};
// Functions listed by every `grant execute on function … to <role>` statement.
const grantedTo = (sql, role) => [...sql.matchAll(/grant\s+execute\s+on\s+function\s+([^;]*?)\s+to\s+([a-z_,\s]+);/gi)]
  .filter(m => m[2].split(',').map(r => r.trim()).includes(role))
  .map(m => m[1].replace(/\s+/g, '')).join(',');
const STATION_NEW = ['private.manages_station', 'public.admin_stations', 'public.set_station_mode',
  'public.enroll_card_for_username', 'public.hardware_enrollment_scan'];
const STATION_CHANGED = ['public.enroll_card', 'public.hardware_assignment', 'public.hardware_check_in'];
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
    await installAuthStubs(db);
    await db.exec(await readFile(schemaUrl,'utf8'));
    await db.exec(`insert into auth.users values ('${owner}'),('${alice}'),('${bob}'),('${admin}');
      insert into private.admins values ('${admin}');
      insert into public.stations(id,label,device_secret_hash,managed_by) values ('${station}','Station 01',encode(extensions.digest('${key}','sha256'),'hex'),'${owner}');`);
    await as(owner);
    const event = await call('save_activity',[null,details()]);
    const second = await call('save_activity',[null,details({title:'Second activity'})]);
    // An event of another organizer, never assigned to `station`.
    await as(bob);
    const bobEvent = await call('save_activity',[null,details({title:'Bob event'})]);
    const rowsOf = async (sql, params=[]) => { await db.exec('reset role'); return (await db.query(sql, params)).rows; };

    await t.test('publication and rescheduling accept any start, past or distant', async () => {
      await as(owner);
      const distant = await call('save_activity',[null,details({title:'Distant',start_at:iso(60*24*60),end_at:iso(61*24*60)})]);
      assert.ok(distant.id);
      const moved = await call('save_activity',[distant.id,details({title:'Distant',start_at:iso(-60)})]);
      assert.equal(Date.parse(moved.start_at),Date.parse(iso(-60)));
      const past = await call('save_activity',[null,details({title:'Already over',start_at:iso(-180),end_at:iso(-120)})]);
      assert.ok(past.id);
      await assert.rejects(call('save_activity',[past.id,details()]), /event is closed/);
    });
    await t.test('only end after start and an ordered, complete check-in window are required', async () => {
      await as(owner);
      const wide = await call('save_activity',[null,details({title:'Two-day window',start_at:iso(60),end_at:iso(120),
        check_in_opens_at:iso(-24*60),check_in_closes_at:iso(24*60)})]);
      assert.equal(Date.parse(wide.check_in_closes_at),Date.parse(iso(24*60)));
      assert.ok(Date.parse(wide.check_in_closes_at) > Date.parse(wide.end_at));
      for (const invalid of [
        {end_at:iso(10)},
        {check_in_opens_at:iso(40),check_in_closes_at:iso(40)},
        {check_in_opens_at:iso(41)},
        {check_in_opens_at:null},
        {check_in_closes_at:null},
        {attendance_enabled:false},
      ]) await assert.rejects(call('save_activity',[null,details(invalid)]), JSON.stringify(invalid));
    });
    await t.test('manual arrival is rejected outside the configured window', async () => {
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
      // must keep the stored timestamps exactly.
      const changed = await call('save_activity', [
        event.id, { ...exact, title: 'Updated while event is in progress' },
      ]);
      assert.equal(changed.title, 'Updated while event is in progress');
      assert.equal(changed.start_at, exact.start_at);
      assert.equal(changed.end_at, exact.end_at);
    });
    await t.test('only owner assigns a station; assigning another own event moves the station; a non-owner organizer gets station unavailable', async () => {
      const links = async () => (await rowsOf('select activity_id from public.station_activities where station_id=$1',[station]))
        .map(r => r.activity_id);
      // Not the station owner: same answer as a missing station.
      await as(bob);
      await assert.rejects(call('assign_station',[station,bobEvent.id]), /station unavailable/);
      await assert.rejects(call('assign_station',[station,event.id]), /station unavailable/);
      assert.equal((await call('available_stations')).length,0, 'bob owns no station');
      await as(owner);
      await assert.rejects(call('assign_station',['00000000-0000-0000-0000-0000000000ff',event.id]), /station unavailable/);
      // Owner of the station but not of the event.
      await assert.rejects(call('assign_station',[station,bobEvent.id]), /owner required/);
      assert.deepEqual(await call('assign_station',[station,event.id]),
        {assigned:true,station_id:station,activity_id:event.id,previous_activity_id:null});
      // Another own event: the station leaves the first one.
      assert.equal((await call('assign_station',[station,second.id])).previous_activity_id,event.id);
      assert.deepEqual(await links(),[second.id]);
      // Assigning again is idempotent.
      await as(owner);
      assert.equal((await call('assign_station',[station,second.id])).previous_activity_id,null);
      assert.deepEqual(await links(),[second.id]);
      // An admin does not manage a station owned by an organizer.
      await as(admin);
      const adminEvent = await call('save_activity',[null,details({title:'Admin event'})]);
      await assert.rejects(call('assign_station',[station,adminEvent.id]), /station unavailable/);
      // Back to the first event for the next tests.
      await as(owner);
      assert.equal((await call('assign_station',[station,event.id])).previous_activity_id,second.id);
      assert.deepEqual(await links(),[event.id]);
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
      await assert.rejects(call('hardware_check_in',[bobEvent.id,key,card]), /stale assignment/);
      // Unknown card: a distinct answer for the device (HTTP 200), not an exception.
      assert.deepEqual(await call('hardware_check_in',[event.id,key,'00000000']),
        {checked_in:false,reason:'UNKNOWN_CARD'});
      const assignment = await call('hardware_assignment',[key]);
      assert.equal(assignment.activity_id,event.id); assert.equal(assignment.check_in_open,true);
      const first = await call('hardware_check_in',[event.id,key,card.toLowerCase()]);
      const repeat = await call('hardware_check_in',[event.id,key,card]);
      assert.equal(first.checked_in,true); assert.equal(first.duplicate,false);
      assert.equal(repeat.duplicate,true); assert.equal(repeat.checked_in_at,first.checked_in_at);
    });
    await t.test('station modes: admin-only enrollment, private short-lived scans, distinct refusals', async () => {
      const scanCount = async () => {
        await db.exec('reset role');
        return (await db.query('select count(*)::int as n from private.station_scans')).rows[0].n;
      };
      await sudo(`insert into public.account_usernames(user_id,username) values ('${bob}','bob_9')`);
      // Shared admin pool for this test (restored to the organizer at the end).
      await sudo(`update public.stations set managed_by=null where id='${station}'`);

      // Non-admins: no station list, no mode switch, no username enrollment, no device call, no scan table.
      await as(alice);
      await assert.rejects(call('admin_stations'), /administrator required/);
      await assert.rejects(call('set_station_mode',[station,'ENROLLMENT']), /station manager required/);
      await assert.rejects(call('enroll_card_for_username',['bob_9',newCard]), /administrator required/);
      await assert.rejects(call('hardware_enrollment_scan',[key,newCard]), /permission denied/);
      await assert.rejects(db.query('select * from private.station_scans'));
      await as(null,'anon');
      await assert.rejects(call('admin_stations'), /permission denied/);
      await assert.rejects(call('set_station_mode',[station,'ENROLLMENT']), /permission denied/);
      await assert.rejects(db.query('select * from private.station_scans'));

      await as(admin);
      let listed = await call('admin_stations');
      assert.ok(Date.parse(listed.server_now) > 0);
      assert.equal(listed.stations.length,1);
      let row = listed.stations[0];
      assert.equal(row.id,station); assert.equal(row.label,'Station 01'); assert.equal(row.mode,'EVENT');
      assert.equal(row.enrollment_until,null); assert.equal(row.activity_id,event.id);
      assert.equal(typeof row.activity_title,'string'); assert.equal(row.last_scan,null);
      assert.equal(row.activity.id,event.id); assert.equal('activities' in row,false);
      await assert.rejects(call('set_station_mode',[station,'FOO']), /invalid station mode/);
      await as(null,'anon');
      await assert.rejects(call('hardware_enrollment_scan',[key,newCard]), /not in enrollment mode/);

      // Enrollment lasts 15 minutes and blocks check-ins at this station.
      await as(admin);
      const started = await call('set_station_mode',[station,'ENROLLMENT']);
      assert.equal(started.station_id,station); assert.equal(started.mode,'ENROLLMENT');
      const left = Date.parse(started.enrollment_until) - Date.now();
      assert.ok(left > 14 * 60_000 && left <= 15 * 60_000 + 5_000, `enrollment must last 15 minutes (${left} ms)`);
      await as(null,'anon');
      const assignment = await call('hardware_assignment',[key]);
      assert.equal(assignment.mode,'ENROLLMENT'); assert.equal(assignment.check_in_open,false);
      await assert.rejects(call('hardware_check_in',[event.id,key,card]), /station in enrollment mode/);
      await assert.rejects(call('hardware_enrollment_scan',['wrong',newCard]), /device denied/);
      await assert.rejects(call('hardware_enrollment_scan',[key,'ZZ112233']), /invalid UID/);
      assert.deepEqual(await call('hardware_enrollment_scan',[key,newCard.toLowerCase()]), {captured:true});

      await as(admin);
      row = (await call('admin_stations')).stations[0];
      assert.equal(row.mode,'ENROLLMENT'); assert.ok(row.enrollment_until);
      assert.equal(row.last_scan.card_uid,newCard); assert.equal(row.last_scan.already_linked,false);

      // One row per station: a newer scan replaces the previous one; a linked card is flagged.
      await as(null,'anon'); await call('hardware_enrollment_scan',[key,card]);
      assert.equal(await scanCount(),1);
      await as(admin);
      row = (await call('admin_stations')).stations[0];
      assert.equal(row.last_scan.card_uid,card); assert.equal(row.last_scan.already_linked,true);

      // A scan is visible 2 minutes; admin_stations and hardware_assignment purge older ones.
      await sudo(`update private.station_scans set scanned_at=now()-interval '3 minutes'`);
      await as(admin); assert.equal((await call('admin_stations')).stations[0].last_scan,null);
      assert.equal(await scanCount(),0);
      await as(null,'anon'); await call('hardware_enrollment_scan',[key,newCard]);
      await sudo(`update private.station_scans set scanned_at=now()-interval '3 minutes'`);
      await as(null,'anon'); await call('hardware_assignment',[key]);
      assert.equal(await scanCount(),0);

      // Linking by exact username; the plain UID is deleted once linked.
      await as(null,'anon'); await call('hardware_enrollment_scan',[key,newCard]);
      await as(admin);
      await assert.rejects(call('enroll_card_for_username',['bob',newCard]), /username not found/);
      await assert.rejects(call('enroll_card_for_username',['bob_9','12345']), /invalid UID/);
      assert.equal(await scanCount(),1);
      await as(admin);
      assert.deepEqual(await call('enroll_card_for_username',[' Bob_9 ',newCard.toLowerCase()]),
        {enrolled:true,user_id:bob,username:'bob_9'});
      assert.equal(await scanCount(),0);
      await as(admin);
      await assert.rejects(call('enroll_card_for_username',['bob_9',newCard]), /duplicate key/);

      // Back to event mode deletes any pending scan; the device can no longer capture.
      await as(null,'anon'); await call('hardware_enrollment_scan',[key,ownerCard]);
      await as(admin);
      const stopped = await call('set_station_mode',[station,'EVENT']);
      assert.equal(stopped.mode,'EVENT'); assert.equal(stopped.enrollment_until,null);
      assert.equal(await scanCount(),0);
      await as(null,'anon');
      await assert.rejects(call('hardware_enrollment_scan',[key,newCard]), /not in enrollment mode/);
      const back = await call('hardware_assignment',[key]);
      assert.equal(back.mode,'EVENT'); assert.equal(back.check_in_open,true);

      // A forgotten enrollment falls back to EVENT mode by itself.
      await sudo(`update public.stations set enrollment_until=now()-interval '1 second' where id='${station}'`);
      await as(null,'anon');
      assert.equal((await call('hardware_assignment',[key])).mode,'EVENT');
      await assert.rejects(call('hardware_enrollment_scan',[key,newCard]), /not in enrollment mode/);
      await as(admin);
      row = (await call('admin_stations')).stations[0];
      assert.equal(row.mode,'EVENT'); assert.equal(row.enrollment_until,null);
      await sudo(`update public.stations set enrollment_until=null where id='${station}'`);

      // Distinct device refusals, without personal data.
      await as(null,'anon');
      assert.deepEqual(await call('hardware_check_in',[event.id,key,'0000AAAA']),
        {checked_in:false,reason:'UNKNOWN_CARD'});
      await as(admin); await call('enroll_card',[owner,ownerCard]);
      await as(null,'anon');
      assert.deepEqual(await call('hardware_check_in',[event.id,key,ownerCard]),
        {checked_in:false,reason:'NOT_REGISTERED'});

      // "Their" stations: managed by another admin = invisible and not switchable,
      // with the same error as a station that does not exist.
      await sudo(`update public.stations set managed_by='${owner}' where id='${station}'`);
      await as(admin);
      assert.equal((await call('admin_stations')).stations.length,0);
      await assert.rejects(call('set_station_mode',[station,'ENROLLMENT']), /station manager required/);
      await assert.rejects(call('set_station_mode',['00000000-0000-0000-0000-0000000000ff','ENROLLMENT']),
        /station manager required/);
      await sudo(`update public.stations set managed_by='${admin}' where id='${station}'`);
      await as(admin); assert.equal((await call('admin_stations')).stations.length,1);
      await sudo(`update public.stations set managed_by='${owner}' where id='${station}'`);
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
      await as(null,'anon');
      assert.deepEqual(await call('hardware_check_in',[event.id,key,card]),
        {checked_in:false,reason:'NOT_REGISTERED'}, 'a member who left is refused without an exception');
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
    await t.test('station reuse: a removed event is refused, the newly assigned one is accepted', async () => {
      await as(owner); await call('unassign_station',[station,event.id]);
      await call('assign_station',[station,second.id]);
      await as(alice); await call('join_activity',[second.id]);
      await as(null,'anon'); await assert.rejects(call('hardware_check_in',[event.id,key,card]), /stale assignment/);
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
    await t.test('a check-in window outlasting end_at keeps scans, manual arrival and the station usable', async () => {
      const lateStation = '00000000-0000-0000-0000-000000000006';
      const lateKey = 'late-device-key-with-more-than-32-characters';
      await sudo(`insert into public.stations(id,label,device_secret_hash,managed_by) values ('${lateStation}','Station 02',encode(extensions.digest('${lateKey}','sha256'),'hex'),'${owner}')`);
      await as(owner);
      const long = await call('save_activity',[null,details({title:'Long window',check_in_closes_at:iso(48*60)})]);
      const other = await call('save_activity',[null,details({title:'Other event'})]);
      await as(alice); await call('join_activity',[long.id]);
      await as(bob); await call('join_activity',[long.id]);
      await sudo(`update public.activities set start_at=now()-interval '3 hours',end_at=now()-interval '2 hours' where id='${long.id}'`);
      const listed = async () => (await call('available_stations')).find(s=>s.id===lateStation);
      await as(owner);
      await call('assign_station',[lateStation,long.id]);
      assert.equal((await listed()).activity.id,long.id, 'the event stays on the station after end_at');
      await as(bob);
      assert.equal(await listed(),undefined, 'another organizer does not see the station');
      await assert.rejects(call('assign_station',[lateStation,bobEvent.id]), /station unavailable/);
      await as(owner);
      assert.equal((await call('manual_check_in',[long.id,bob])).method,'MANUAL');
      await as(null,'anon');
      assert.equal((await call('hardware_assignment',[lateKey])).check_in_open,true);
      assert.equal((await call('hardware_check_in',[long.id,lateKey,card])).checked_in,true);
      await sudo(`update public.activities set check_in_opens_at=now()-interval '2 hours',check_in_closes_at=now()-interval '1 hour' where id='${long.id}'`);
      await as(owner);
      assert.equal((await listed()).activity,null, 'a finished event no longer holds the station');
      await assert.rejects(call('assign_station',[lateStation,long.id]), /event not eligible/);
      // The finished event is not reported as moved.
      assert.equal((await call('assign_station',[lateStation,other.id])).previous_activity_id,null);
    });

    const multiStation = '00000000-0000-0000-0000-000000000007';
    const multiKey = 'multi-device-key-with-more-than-32-characters';
    let morning, evening;
    await t.test('a station carries one event: its title on the device, a reassignment makes the old event stale', async () => {
      await sudo(`insert into public.stations(id,label,device_secret_hash,managed_by) values ('${multiStation}','Station 03',encode(extensions.digest('${multiKey}','sha256'),'hex'),'${owner}')`);
      await as(null,'anon');
      let assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,null); assert.equal(assignment.title,null);
      assert.equal(assignment.check_in_open,false); assert.equal('events' in assignment,false);

      await as(owner);
      morning = await call('save_activity',[null,details({title:'Morning'})]);
      evening = await call('save_activity',[null,details({title:'Evening'})]);
      assert.equal(morning.check_in_mode,'STANDARD');
      await call('assign_station',[multiStation,morning.id]);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,morning.id); assert.equal(assignment.title,'Morning');
      assert.equal(assignment.check_in_open,true);
      await as(alice); await call('join_activity',[morning.id]); await call('join_activity',[evening.id]);

      // Reassignment: the station moves to the evening; the device's morning activity_id is stale.
      await as(owner);
      assert.equal((await call('assign_station',[multiStation,evening.id])).previous_activity_id,morning.id);
      assert.equal((await rowsOf('select count(*)::int as n from public.station_activities where station_id=$1',
        [multiStation]))[0].n,1);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,evening.id); assert.equal(assignment.title,'Evening');
      assert.equal(assignment.check_in_open,true); assert.equal('events' in assignment,false);
      await assert.rejects(call('hardware_check_in',[morning.id,multiKey,card]), /stale assignment/);

      // One scan, one arrival: only the station's event.
      const first = await call('hardware_check_in',[evening.id,multiKey,card]);
      assert.equal(first.checked_in,true); assert.equal(first.duplicate,false); assert.equal(first.activity_id,evening.id);
      assert.equal(first.method,'RFID'); assert.equal('accepted' in first,false);
      const rows = await rowsOf(`select activity_id, attendance_status, station_id from public.participations
        where user_id=$1 and activity_id in ($2,$3)`,[alice,morning.id,evening.id]);
      assert.equal(rows.find(r => r.activity_id === evening.id).attendance_status,'CHECKED_IN');
      assert.equal(rows.find(r => r.activity_id === evening.id).station_id,multiStation);
      assert.equal(rows.find(r => r.activity_id === morning.id).attendance_status,'JOINED');
      await as(null,'anon');
      const repeat = await call('hardware_check_in',[evening.id,multiKey,card]);
      assert.equal(repeat.checked_in,true); assert.equal(repeat.duplicate,true);

      // Window closed: a member gets the exception, others their refusal.
      await as(bob); await call('join_activity',[evening.id]);
      await sudo(`update public.activities set check_in_opens_at=now()-interval '2 hours',
        check_in_closes_at=now()-interval '1 hour' where id='${evening.id}'`);
      await as(null,'anon');
      assert.equal((await call('hardware_assignment',[multiKey])).check_in_open,false);
      await assert.rejects(call('hardware_check_in',[evening.id,multiKey,newCard]), /check-in window is closed/);
      assert.deepEqual(await call('hardware_check_in',[evening.id,multiKey,ownerCard]),
        {checked_in:false,reason:'NOT_REGISTERED'});
      assert.deepEqual(await call('hardware_check_in',[evening.id,multiKey,'DEADBEEF']),
        {checked_in:false,reason:'UNKNOWN_CARD'});

      // Enrollment mode still wins over the event.
      await sudo(`update public.stations set enrollment_until=now()+interval '15 minutes' where id='${multiStation}'`);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.mode,'ENROLLMENT'); assert.equal(assignment.check_in_open,false);
      await assert.rejects(call('hardware_check_in',[evening.id,multiKey,card]), /station in enrollment mode/);
      await sudo(`update public.stations set enrollment_until=null where id='${multiStation}'`);
    });
    await t.test('available stations, admin view and event removal', async () => {
      const find = async () => (await call('available_stations')).find(s => s.id === multiStation);
      await as(owner);
      let row = await find();
      assert.equal(row.activity_id,evening.id);
      assert.deepEqual(row.activity,{id:evening.id,title:'Evening',check_in_mode:'STANDARD',mine:true});
      assert.equal('activities' in row,false); assert.equal('available' in row,false);
      await as(bob);
      assert.equal(await find(),undefined, 'only the owner lists the station');

      // Shared admin pool: the admin sees it and may move it to his own event.
      await sudo(`update public.stations set managed_by=null where id='${multiStation}'`);
      await as(admin);
      assert.deepEqual((await find()).activity,{id:evening.id,title:'Evening',check_in_mode:'STANDARD',mine:false});
      const adminRow = (await call('admin_stations')).stations.find(s => s.id === multiStation);
      assert.equal(adminRow.activity_id,evening.id); assert.equal(adminRow.activity_title,'Evening');
      assert.deepEqual(adminRow.activity,{id:evening.id,title:'Evening',check_in_mode:'STANDARD',organizer_is_me:false});
      assert.equal('activities' in adminRow,false);
      const poolEvent = await call('save_activity',[null,details({title:'Pool event'})]);
      assert.equal((await call('assign_station',[multiStation,poolEvent.id])).previous_activity_id,evening.id);
      await call('unassign_station',[multiStation,poolEvent.id]);
      assert.equal((await call('admin_stations')).stations.find(s => s.id === multiStation).activity,null);
      await sudo(`update public.stations set managed_by='${owner}' where id='${multiStation}'`);
      await as(owner); await call('assign_station',[multiStation,evening.id]);

      // Only the event organizer or the station owner removes an event.
      await as(bob);
      await assert.rejects(call('unassign_station',[multiStation,evening.id]), /owner required/);
      await assert.rejects(call('unassign_station',['00000000-0000-0000-0000-0000000000ff',evening.id]), /station unavailable/);
      await as(owner);
      assert.deepEqual(await call('unassign_station',[multiStation,evening.id]),
        {unassigned:true,station_id:multiStation,activity_id:evening.id});
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[evening.id,multiKey,card]), /stale assignment/);
      const assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,null); assert.equal(assignment.title,null);
      await as(owner);
      await assert.rejects(call('unassign_station',[multiStation,evening.id]), /assignment not found/);
      assert.equal((await find()).activity,null);
    });
    await t.test('user check (TEST): admin only, any card, no window, while ACTIVE and visible', async () => {
      const testStation = '00000000-0000-0000-0000-000000000008';
      const testKey = 'trial-device-key-with-more-than-32-characters';
      await sudo(`insert into public.stations(id,label,device_secret_hash) values ('${testStation}','Station 04',encode(extensions.digest('${testKey}','sha256'),'hex'))`);
      const userCheck = extra => details({title:'User check',check_in_mode:'TEST',
        check_in_opens_at:null,check_in_closes_at:null,...extra});

      await as(owner);
      await assert.rejects(call('save_activity',[null,userCheck()]), /administrator required/);
      await assert.rejects(call('save_activity',[morning.id,userCheck({title:'Morning'})]), /administrator required/);
      await as(admin);
      await assert.rejects(call('save_activity',[null,userCheck({check_in_opens_at:iso(-5),check_in_closes_at:iso(40)})]),
        /check constraint/);
      await assert.rejects(call('save_activity',[null,userCheck({attendance_enabled:false})]), /check constraint/);
      const trial = await call('save_activity',[null,userCheck()]);
      assert.equal(trial.check_in_mode,'TEST'); assert.equal(trial.check_in_opens_at,null);
      // An edit that does not send the mode keeps it.
      const edited = await call('save_activity',[trial.id,details({title:'User check v2',check_in_opens_at:null,check_in_closes_at:null})]);
      assert.equal(edited.check_in_mode,'TEST'); assert.equal(edited.title,'User check v2');
      await call('assign_station',[testStation,trial.id]);

      const counts = async () => (await rowsOf(`select (select count(*)::int from public.card_links) as cards,
        (select count(*)::int from public.participations where activity_id=$1) as members`,[trial.id]))[0];
      const before = await counts();
      assert.equal(before.members,0);
      await as(null,'anon');
      let assignment = await call('hardware_assignment',[testKey]);
      assert.equal(assignment.check_in_open,true); assert.equal(assignment.title,'User check v2');
      assert.equal(assignment.activity_id,trial.id); assert.equal('events' in assignment,false);

      // Unknown card: accepted, nothing written, no participation or card link created.
      const unknown = await call('hardware_check_in',[trial.id,testKey,'0BADCAFE']);
      assert.deepEqual(unknown,{checked_in:true,duplicate:false,activity_id:trial.id});
      assert.deepEqual(await counts(),before);
      // Linked card of a non-participant: accepted without writing.
      await as(null,'anon');
      const stranger = await call('hardware_check_in',[trial.id,testKey,ownerCard]);
      assert.equal(stranger.checked_in,true); assert.equal(stranger.attendance_status,undefined);
      assert.deepEqual(await counts(),before);
      // A participant gets an attendance record.
      await as(alice); await call('join_activity',[trial.id]);
      await as(null,'anon');
      const arrival = await call('hardware_check_in',[trial.id,testKey,card]);
      assert.equal(arrival.checked_in,true); assert.equal(arrival.attendance_status,'CHECKED_IN');
      assert.equal(arrival.method,'RFID'); assert.equal('accepted' in arrival,false);
      // Manual arrival has no window either.
      await as(bob); await call('join_activity',[trial.id]);
      await as(admin); assert.equal((await call('manual_check_in',[trial.id,bob])).method,'MANUAL');

      // Still accepted after end_at while ACTIVE.
      await sudo(`update public.activities set start_at=now()-interval '3 hours',end_at=now()-interval '2 hours' where id='${trial.id}'`);
      await as(null,'anon');
      assert.equal((await call('hardware_check_in',[trial.id,testKey,'0BADCAFE'])).checked_in,true);
      assignment = await call('hardware_assignment',[testKey]);
      assert.equal(assignment.check_in_open,true); assert.equal(assignment.title,'User check v2');

      // Another event takes the station: the first one becomes stale.
      await as(admin);
      const trial2 = await call('save_activity',[null,userCheck({title:'User check 2'})]);
      assert.equal((await call('assign_station',[testStation,trial2.id])).previous_activity_id,trial.id);
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[trial.id,testKey,'0BADCAFE']), /stale assignment/);
      assert.equal((await call('hardware_assignment',[testKey])).title,'User check 2');

      // COMPLETED or hidden: the event leaves the station.
      await as(admin); await call('set_activity_state',[trial2.id,'COMPLETED']);
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[trial2.id,testKey,card]), /stale assignment/);
      assert.equal((await call('hardware_assignment',[testKey])).activity_id,null);
      await as(admin);
      assert.equal((await call('assign_station',[testStation,trial.id])).previous_activity_id,null,
        'a finished event is not reported as moved');
      await as(null,'anon');
      assert.equal((await call('hardware_assignment',[testKey])).activity_id,trial.id);
      await as(admin); await call('hide_activity',[trial.id]);
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[trial.id,testKey,card]), /stale assignment/);
      assignment = await call('hardware_assignment',[testKey]);
      assert.equal(assignment.activity_id,null); assert.equal(assignment.check_in_open,false);
    });
  } finally { await db.close(); }
});

const checkInMigrationUrl = new URL('../migrations/20261203_checkin_no_limits.sql', import.meta.url);
const normalizeFn = source => source.replace(/^create\s+(?:or\s+replace\s+)?function/i, 'create function').replace(/\s+/g, ' ');

// Every function of checkin_no_limits is redefined by 20261203_station_multi_events.sql,
// which is compared with schema.sql below: only the replay and the constraint are checked here.
test('check-in without limits: migration can be replayed on the baseline', async () => {
  const schema = await readFile(schemaUrl,'utf8');
  const migration = await readFile(checkInMigrationUrl,'utf8');
  const db = new PGlite({extensions:{pgcrypto}});
  try {
    await installAuthStubs(db);
    await db.exec(schema);
    await db.exec(migration);
    await db.exec(migration);
    const { rows } = await db.query(`select count(*)::int as n from pg_constraint
      where conrelid='public.activities'::regclass and contype='c'
        and pg_get_constraintdef(oid) like '%check_in_opens_at%'`);
    assert.equal(rows[0].n,1);
  } finally { await db.close(); }
});

test('station modes: schema.sql and migration define the same guarded surface', async () => {
  const sources = { 'schema.sql': await readFile(schemaUrl,'utf8'), migration: await readFile(migrationUrl,'utf8') };
  for (const [file, sql] of Object.entries(sources)) {
    for (const name of [...STATION_NEW, ...STATION_CHANGED]) {
      const source = fnSource(sql, name);
      assert.match(source.slice(0, source.indexOf('$$')), /security\s+definer\s+set\s+search_path\s*=\s*''/,
        `${file}: ${name} must be security definer with an empty search_path`);
    }
    // The plain-UID buffer: RLS on, every privilege revoked, never granted.
    assert.match(sql, /create table (if not exists )?private\.station_scans/);
    assert.match(sql, /alter table private\.station_scans enable row level security;/);
    assert.match(sql, /revoke all on private\.station_scans from public, anon, authenticated;/);
    assert.doesNotMatch(sql, /grant[^;]*station_scans/i, `${file}: station_scans must never be granted`);
    assert.match(sql, /managed_by uuid references auth\.users\(id\)/);
    assert.match(sql, /enrollment_until timestamptz/);

    // Callable surface: 3 admin functions for authenticated, 1 device function for anon, helper private.
    const anon = grantedTo(sql,'anon'), authenticated = grantedTo(sql,'authenticated');
    assert.ok(anon.includes('public.hardware_enrollment_scan(text,text)'), `${file}: device scan granted to anon`);
    assert.ok(!authenticated.includes('public.hardware_enrollment_scan('), `${file}: device scan not granted to authenticated`);
    for (const signature of ['public.admin_stations()', 'public.set_station_mode(uuid,text)', 'public.enroll_card_for_username(text,text)']) {
      assert.ok(authenticated.includes(signature), `${file}: ${signature} granted to authenticated`);
      assert.ok(!anon.includes(signature), `${file}: ${signature} not granted to anon`);
    }
    assert.ok(!`${anon},${authenticated}`.includes('manages_station'), `${file}: manages_station stays private`);

    // Authorization is checked before any read or write.
    for (const name of ['public.admin_stations', 'public.set_station_mode', 'public.enroll_card_for_username']) {
      const source = fnSource(sql, name);
      const body = source.slice(source.search(/\bbegin\b/i));
      const guard = body.search(/private\.(is_admin|manages_station)\(/);
      const firstAccess = body.search(/\b(from|update|insert|delete)\b/i);
      assert.ok(guard >= 0 && guard < firstAccess, `${file}: ${name} must check is_admin/manages_station first`);
    }

    // Distinct refusals for the device, shared strings with the firmware.
    const checkIn = fnSource(sql, 'public.hardware_check_in');
    assert.ok(checkIn.includes("'UNKNOWN_CARD'") && checkIn.includes("'NOT_REGISTERED'"), `${file}: refusal reasons`);
    assert.ok(checkIn.includes("'reason'"), `${file}: refusal key`);
    assert.doesNotMatch(checkIn, /raise exception 'unknown card'/);
    assert.match(checkIn, /raise exception 'station in enrollment mode'/);
    assert.ok(fnSource(sql, 'public.hardware_assignment').includes("'mode'"), `${file}: assignment exposes the mode`);
    assert.ok(fnSource(sql, 'public.hardware_enrollment_scan').includes("'captured'"), `${file}: scan answer`);
    assert.match(fnSource(sql, 'public.enroll_card'), /delete from private\.station_scans/);
    assert.match(fnSource(sql, 'public.set_station_mode'), /interval '15 minutes'/);
    for (const name of ['public.admin_stations', 'public.hardware_assignment']) {
      assert.match(fnSource(sql, name), /delete from private\.station_scans where scanned_at < now\(\) - interval '2 minutes'/,
        `${file}: ${name} purges scans older than 2 minutes`);
    }
  }

  // No drift: every function body of the migration is the one of the baseline, except the
  // ones redefined later by 20261203_checkin_no_limits.sql, 20261203_station_multi_events.sql
  // or 20261207_station_single_event_participants.sql.
  const normalize = source => source.replace(/^create\s+(?:or\s+replace\s+)?function/i, 'create function').replace(/\s+/g, ' ');
  const redefinedLater = ['public.hardware_assignment', 'public.hardware_check_in', 'public.admin_stations',
    'private.manages_station', 'public.set_station_mode', 'public.enroll_card'];
  for (const name of [...STATION_NEW, ...STATION_CHANGED].filter(n => !redefinedLater.includes(n))) {
    assert.equal(normalize(fnSource(sources.migration, name)), normalize(fnSource(sources['schema.sql'], name)),
      `${name} differs between schema.sql and the migration`);
  }

  const migration = sources.migration;
  assert.ok(migration.startsWith('-- Apply manually to an EXISTING'), 'migration header');
  assert.match(migration, /^begin;$/m);
  assert.ok(migration.trimEnd().endsWith('commit;'));
  assert.doesNotMatch(migration, /^\s*drop\s/im, 'migration drops nothing');
  assert.doesNotMatch(migration, /create function/i, 'migration only uses create or replace');
  assert.match(migration, /add column if not exists managed_by/);
  assert.match(migration, /add column if not exists enrollment_until/);
});

test('station modes migration replays on the baseline and keeps privileges', async () => {
  const db = new PGlite({extensions:{pgcrypto}});
  try {
    await installAuthStubs(db);
    await db.exec(await readFile(schemaUrl,'utf8'));
    const migration = await readFile(migrationUrl,'utf8');
    await db.exec(migration);
    await db.exec(migration);
    const can = async (role, fn) => (await db.query(
      'select has_function_privilege($1::name,$2::text,\'execute\') as ok',[role,fn])).rows[0].ok;
    assert.equal(await can('anon','public.hardware_enrollment_scan(text,text)'),true);
    assert.equal(await can('authenticated','public.hardware_enrollment_scan(text,text)'),false);
    for (const fn of ['public.admin_stations()','public.set_station_mode(uuid,text)','public.enroll_card_for_username(text,text)']) {
      assert.equal(await can('authenticated',fn),true, fn);
      assert.equal(await can('anon',fn),false, fn);
    }
    // Replaced functions keep their original grants.
    assert.equal(await can('anon','public.hardware_check_in(uuid,text,text)'),true);
    assert.equal(await can('anon','public.hardware_assignment(text)'),true);
    assert.equal(await can('authenticated','public.enroll_card(uuid,text)'),true);
    assert.equal(await can('authenticated','private.manages_station(uuid)'),false);
    assert.equal(await can('anon','private.manages_station(uuid)'),false);
    for (const role of ['anon','authenticated']) {
      const table = (await db.query(
        'select has_table_privilege($1::name,\'private.station_scans\',\'select,insert,update,delete\') as ok',[role])).rows[0].ok;
      assert.equal(table,false, `${role} must not touch private.station_scans`);
    }
    const rls = (await db.query(
      "select relrowsecurity as enabled from pg_class where oid='private.station_scans'::regclass")).rows[0].enabled;
    assert.equal(rls,true);
  } finally { await db.close(); }
});

const multiMigrationUrl = new URL('../migrations/20261203_station_multi_events.sql', import.meta.url);
const MULTI_CHANGED = ['public.save_activity', 'private.record_arrival', 'public.available_stations', 'public.assign_station',
  'public.unassign_station', 'public.hardware_assignment', 'public.hardware_check_in', 'public.admin_stations',
  'private.station_event_live'];
const singleMigrationUrl = new URL('../migrations/20261207_station_single_event_participants.sql', import.meta.url);
// Redefined again by 20261207_station_single_event_participants.sql.
const SINGLE_CHANGED = ['private.manages_station', 'public.set_station_mode', 'public.available_stations',
  'public.admin_stations', 'public.assign_station', 'public.unassign_station', 'public.hardware_assignment',
  'public.hardware_check_in', 'public.enroll_card'];
// Added by 20261207_station_single_event_participants.sql (scan queue for the organizer).
const SCAN_NEW = ['private.organizer_add_member', 'public.activity_scan_queue', 'public.organizer_scan_alerts',
  'public.add_scanned_participant', 'public.link_scanned_card'];
const SCAN_PUBLIC = ['public.activity_scan_queue(uuid)', 'public.organizer_scan_alerts()',
  'public.add_scanned_participant(uuid,uuid)', 'public.link_scanned_card(uuid,uuid,text,boolean)'];

test('station multi-events: migration matches schema.sql, replays after the 03/12 migrations and moves assignments', async () => {
  const schema = await readFile(schemaUrl,'utf8');
  const migration = await readFile(multiMigrationUrl,'utf8');
  const singleMigration = await readFile(singleMigrationUrl,'utf8');
  for (const name of MULTI_CHANGED) {
    for (const [file, sql] of [['schema.sql', schema], ['migration', migration]]) {
      const source = fnSource(sql, name);
      assert.match(source.slice(0, source.indexOf('$$')), /security\s+definer\s+set\s+search_path\s*=\s*''/,
        `${file}: ${name} must be security definer with an empty search_path`);
    }
    // A function redefined by the 07/12 migration is compared with that migration instead.
    const latest = SINGLE_CHANGED.includes(name) ? singleMigration : migration;
    assert.equal(normalizeFn(fnSource(latest, name)), normalizeFn(fnSource(schema, name)),
      `${name} differs between schema.sql and its latest migration`);
  }
  assert.ok(migration.startsWith('-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.'),
    'migration header');
  assert.match(migration, /^begin;$/m);
  assert.ok(migration.trimEnd().endsWith('commit;'));
  assert.doesNotMatch(migration, /^\s*drop\s/im, 'migration drops nothing');
  assert.doesNotMatch(migration, /create function/i, 'migration only uses create or replace');
  assert.match(migration, /add column if not exists check_in_mode/);
  assert.match(migration, /create table if not exists public\.station_activities/);
  // Messages the old backend and app rely on.
  for (const message of ['owner required', 'event not eligible', 'station unavailable',
    'station is assigned to another active event', 'stale assignment', 'device denied', 'invalid UID',
    'station in enrollment mode', 'check-in window is closed', 'active membership required', 'administrator required']) {
    assert.ok(migration.includes(`'${message}'`), `migration keeps '${message}'`);
  }

  const db = new PGlite({extensions:{pgcrypto}});
  try {
    const can = async (role, fn) => (await db.query(
      'select has_function_privilege($1::name,$2::text,\'execute\') as ok',[role,fn])).rows[0].ok;
    const linkTableIsPrivate = async () => {
      for (const role of ['anon','authenticated']) {
        const table = (await db.query(
          'select has_table_privilege($1::name,\'public.station_activities\',\'select,insert,update,delete\') as ok',[role])).rows[0].ok;
        assert.equal(table,false, `${role} must not touch public.station_activities`);
        assert.equal(await can(role,'private.station_event_live(uuid)'),false, `${role} must not call station_event_live`);
      }
      const rls = (await db.query(
        "select relrowsecurity as enabled from pg_class where oid='public.station_activities'::regclass")).rows[0].enabled;
      assert.equal(rls,true);
    };
    const constraints = async pattern => (await db.query(`select count(*)::int as n from pg_constraint
      where conrelid='public.activities'::regclass and contype='c' and pg_get_constraintdef(oid) like $1`,[pattern])).rows[0].n;

    await installAuthStubs(db);
    await db.exec(schema);
    await linkTableIsPrivate();
    await db.exec(await readFile(migrationUrl,'utf8'));
    await db.exec(await readFile(checkInMigrationUrl,'utf8'));
    // An assignment made before this migration, stored on the station row.
    const legacyStation = '00000000-0000-0000-0000-0000000000a1';
    const legacyEvent = '00000000-0000-0000-0000-0000000000a2';
    const trialEvent = '00000000-0000-0000-0000-0000000000a3';
    await db.exec(`insert into auth.users values ('${owner}');
      insert into public.activities(id,organizer_id,title,category,latitude,longitude,location_name,start_at,end_at)
        values ('${legacyEvent}','${owner}','Legacy','Workshop',37.55,127.07,'Campus',now()+interval '1 hour',now()+interval '2 hours');
      insert into public.stations(id,label,device_secret_hash,activity_id)
        values ('${legacyStation}','Legacy',encode(extensions.digest('${key}','sha256'),'hex'),'${legacyEvent}');`);
    await db.exec(migration);
    // A TEST event must survive a replay of the constraint swap; a TEST window is refused.
    const insertTrial = (id, window) => db.exec(`insert into public.activities(id,organizer_id,title,category,latitude,longitude,
        location_name,start_at,end_at,attendance_enabled,check_in_mode${window ? ',check_in_opens_at,check_in_closes_at' : ''})
      values ('${id}','${owner}','Trial','Workshop',37.55,127.07,'Campus',now()+interval '1 hour',now()+interval '2 hours',true,'TEST'
        ${window ? ",now(),now()+interval '1 hour'" : ''});`);
    await assert.rejects(insertTrial('00000000-0000-0000-0000-0000000000a4', true), /check constraint/);
    await insertTrial(trialEvent, false);
    await db.exec(migration);

    const links = (await db.query('select station_id, activity_id, assigned_by from public.station_activities')).rows;
    assert.deepEqual(links.map(l => [l.station_id,l.activity_id,l.assigned_by]),[[legacyStation,legacyEvent,owner]]);
    assert.equal((await db.query('select activity_id from public.stations where id=$1',[legacyStation])).rows[0].activity_id,null);
    assert.equal((await db.query('select check_in_mode from public.activities where id=$1',[trialEvent])).rows[0].check_in_mode,'TEST');
    assert.equal((await db.query('select check_in_mode from public.activities where id=$1',[legacyEvent])).rows[0].check_in_mode,'STANDARD');
    assert.equal(await constraints('%check_in_opens_at%'),1);
    assert.equal(await constraints('%check_in_mode%'),2, 'mode check + window check, no duplicate after replay');

    assert.equal(await can('authenticated','public.unassign_station(uuid,uuid)'),true);
    assert.equal(await can('anon','public.unassign_station(uuid,uuid)'),false);
    for (const fn of ['public.hardware_check_in(uuid,text,text)','public.hardware_assignment(text)']) {
      assert.equal(await can('anon',fn),true, fn);
    }
    for (const fn of ['public.save_activity(uuid,jsonb)','public.available_stations()','public.assign_station(uuid,uuid)',
      'public.admin_stations()']) {
      assert.equal(await can('authenticated',fn),true, fn);
      assert.equal(await can('anon',fn),false, fn);
    }
    await linkTableIsPrivate();
  } finally { await db.close(); }
});

test('station multi-events: schema.sql grants unassign_station to authenticated only', async () => {
  const schema = await readFile(schemaUrl,'utf8');
  assert.ok(grantedTo(schema,'authenticated').includes('public.unassign_station(uuid,uuid)'));
  assert.ok(!grantedTo(schema,'anon').includes('unassign_station'));
  assert.match(schema, /alter table public\.station_activities enable row level security;/);
  assert.match(schema, /revoke all on public\.station_activities from public, anon, authenticated;/);
  assert.match(schema, /-- Legacy: always null since 20261203_station_multi_events; the link lives in public\.station_activities\./);
  assert.match(schema, /create unique index if not exists station_activities_one_per_station on public\.station_activities\(station_id\);/);
});

// Minimal session helpers for the standalone database tests below.
const call = async (db, name, args=[]) =>
  (await db.query(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`,args)).rows[0].value;
const sessionOf = db => ({
  sudo: async sql => { await db.exec('reset role'); return db.exec(sql); },
  as: async (id, role='authenticated') => {
    await db.exec(`reset role; set role ${role};`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id ?? '']);
    await db.query("select set_config('request.jwt.claims',$1,false)",['{}']);
  },
});

test('station single event: migration matches schema.sql, replays twice, keeps one assignment per station', async () => {
  const schema = await readFile(schemaUrl,'utf8');
  const migration = await readFile(singleMigrationUrl,'utf8');
  for (const name of [...SINGLE_CHANGED, ...SCAN_NEW]) {
    for (const [file, sql] of [['schema.sql', schema], ['migration', migration]]) {
      const source = fnSource(sql, name);
      assert.match(source.slice(0, source.indexOf('$$')), /security\s+definer\s+set\s+search_path\s*=\s*''/,
        `${file}: ${name} must be security definer with an empty search_path`);
    }
    assert.equal(normalizeFn(fnSource(migration, name)), normalizeFn(fnSource(schema, name)),
      `${name} differs between schema.sql and the migration`);
  }
  // Concurrent links to one account are serialized before the "already has a card" check.
  for (const [file, sql] of [['schema.sql', schema], ['migration', migration]]) {
    const link = fnSource(sql, 'public.link_scanned_card');
    assert.match(link, /pg_advisory_xact_lock/, `${file}: link_scanned_card takes an advisory lock`);
    assert.ok(link.indexOf('pg_advisory_xact_lock') < link.indexOf('user already has a card'),
      `${file}: the lock comes before the card check`);
  }
  assert.ok(migration.startsWith('-- Apply manually to an EXISTING ActivityMap Supabase pilot database after backup/review.'),
    'migration header');
  assert.match(migration, /^begin;$/m);
  assert.ok(migration.trimEnd().endsWith('commit;'));
  assert.doesNotMatch(migration, /^\s*drop\s/im, 'migration drops nothing');
  assert.doesNotMatch(migration, /create function/i, 'migration only uses create or replace');
  assert.match(migration, /create unique index if not exists station_activities_one_per_station on public\.station_activities\(station_id\);/);
  // Deduplication runs before the index is created.
  assert.ok(migration.indexOf('delete from public.station_activities sa using') < migration.indexOf('create unique index'));
  for (const message of ['owner required', 'event not eligible', 'station unavailable', 'stale assignment',
    'device denied', 'invalid UID', 'station in enrollment mode', 'check-in window is closed', 'station manager required',
    "'UNKNOWN_CARD'", "'NOT_REGISTERED'"]) {
    assert.ok(migration.includes(message.startsWith("'") ? message : `'${message}'`), `migration keeps ${message}`);
  }
  // No multi-event leftovers in the device and station answers.
  for (const sql of [schema, migration]) {
    assert.ok(!fnSource(sql,'public.hardware_assignment').includes(' events'), 'no "N events" title');
    assert.ok(!fnSource(sql,'public.hardware_check_in').includes("'accepted'"), 'no accepted[] in check-in answers');
    assert.ok(!fnSource(sql,'public.available_stations').includes("'activities'"), 'available_stations: activity, not activities');
    assert.ok(!fnSource(sql,'public.admin_stations').includes("'activities'"), 'admin_stations: activity, not activities');
  }

  const db = new PGlite({extensions:{pgcrypto}});
  const { as } = sessionOf(db);
  try {
    await installAuthStubs(db);
    await db.exec(schema);
    // Back to the 03/12 baseline: the 03/12 schema had no unique index, so multi-event links can exist,
    // and no scan queue (the migration creates it).
    await db.exec('drop index public.station_activities_one_per_station; drop table private.event_scan_queue;');
    await db.exec(await readFile(migrationUrl,'utf8'));
    await db.exec(await readFile(checkInMigrationUrl,'utf8'));
    await db.exec(await readFile(multiMigrationUrl,'utf8'));

    const shared = '00000000-0000-0000-0000-0000000000b1';
    const finishedOnly = '00000000-0000-0000-0000-0000000000b2';
    const liveOld = '00000000-0000-0000-0000-0000000000c1';
    const liveNew = '00000000-0000-0000-0000-0000000000c2';
    const finished = '00000000-0000-0000-0000-0000000000c3';
    const insertEvent = (id, title, status) => `insert into public.activities(id,organizer_id,title,category,latitude,longitude,
        location_name,start_at,end_at,attendance_enabled,check_in_opens_at,check_in_closes_at,status)
      values ('${id}','${owner}','${title}','Workshop',37.55,127.07,'Campus',now()-interval '10 minutes',now()+interval '2 hours',
        true,now()-interval '15 minutes',now()+interval '30 minutes','${status}');`;
    await db.exec(`insert into auth.users values ('${owner}');
      ${insertEvent(liveOld,'Live old','ACTIVE')}
      ${insertEvent(liveNew,'Live new','ACTIVE')}
      ${insertEvent(finished,'Finished','COMPLETED')}
      insert into public.stations(id,label,device_secret_hash) values
        ('${shared}','Shared',encode(extensions.digest('${key}','sha256'),'hex')),
        ('${finishedOnly}','Finished only',encode(extensions.digest('other-${key}','sha256'),'hex'));
      -- The finished event was assigned last: a live event still wins.
      insert into public.station_activities(station_id,activity_id,assigned_by,assigned_at) values
        ('${shared}','${liveOld}','${owner}',now()-interval '2 hours'),
        ('${shared}','${liveNew}','${owner}',now()-interval '1 hour'),
        ('${shared}','${finished}','${owner}',now()),
        ('${finishedOnly}','${finished}','${owner}',now());`);

    await db.exec(migration);
    await db.exec(migration);

    const links = (await db.query('select station_id, activity_id from public.station_activities order by station_id')).rows;
    assert.deepEqual(links.map(l => [l.station_id,l.activity_id]),[[shared,liveNew],[finishedOnly,finished]]);
    const index = (await db.query(`select indexdef from pg_indexes
      where schemaname='public' and indexname='station_activities_one_per_station'`)).rows;
    assert.equal(index.length,1);
    assert.match(index[0].indexdef,/CREATE UNIQUE INDEX .* \(station_id\)/);
    await assert.rejects(db.exec(`insert into public.station_activities(station_id,activity_id,assigned_by)
      values ('${shared}','${liveOld}','${owner}')`), /duplicate key value violates unique constraint "station_activities_one_per_station"/);

    // The device now shows the event title.
    await as(null,'anon');
    const assignment = await call(db,'hardware_assignment',[key]);
    assert.equal(assignment.activity_id,liveNew); assert.equal(assignment.title,'Live new');
    assert.equal('events' in assignment,false);
    await db.exec('reset role');

    // Replaced functions keep their grants; the helper stays private.
    const can = async (role, fn) => (await db.query(
      'select has_function_privilege($1::name,$2::text,\'execute\') as ok',[role,fn])).rows[0].ok;
    for (const fn of ['public.hardware_check_in(uuid,text,text)','public.hardware_assignment(text)']) {
      assert.equal(await can('anon',fn),true, fn);
    }
    for (const fn of ['public.available_stations()','public.assign_station(uuid,uuid)','public.unassign_station(uuid,uuid)',
      'public.admin_stations()','public.set_station_mode(uuid,text)']) {
      assert.equal(await can('authenticated',fn),true, fn);
      assert.equal(await can('anon',fn),false, fn);
    }
    for (const role of ['anon','authenticated']) {
      assert.equal(await can(role,'private.manages_station(uuid)'),false, `${role} must not call manages_station`);
      assert.equal(await can(role,'private.organizer_add_member(uuid,uuid)'),false, `${role} must not call organizer_add_member`);
    }
    // The scan queue created by the migration: private, RLS on, organizer functions for authenticated only.
    for (const fn of SCAN_PUBLIC) {
      assert.equal(await can('authenticated',fn),true, fn);
      assert.equal(await can('anon',fn),false, fn);
    }
    for (const role of ['anon','authenticated']) {
      const table = (await db.query(
        'select has_table_privilege($1::name,\'private.event_scan_queue\',\'select,insert,update,delete\') as ok',[role])).rows[0].ok;
      assert.equal(table,false, `${role} must not touch private.event_scan_queue`);
    }
    assert.equal((await db.query(
      "select relrowsecurity as enabled from pg_class where oid='private.event_scan_queue'::regclass")).rows[0].enabled,true);
  } finally { await db.close(); }
});

test('a non-admin organizer owning a station can assign it, cannot switch it to enrollment', async () => {
  const db = new PGlite({extensions:{pgcrypto}});
  const { sudo, as } = sessionOf(db);
  const own = '00000000-0000-0000-0000-0000000000d1';
  const pool = '00000000-0000-0000-0000-0000000000d2';
  try {
    await installAuthStubs(db);
    await db.exec(await readFile(schemaUrl,'utf8'));
    await sudo(`insert into auth.users values ('${owner}'),('${bob}'),('${admin}');
      insert into private.admins values ('${admin}');
      insert into public.stations(id,label,device_secret_hash,managed_by) values
        ('${own}','Owned',encode(extensions.digest('${key}','sha256'),'hex'),'${owner}'),
        ('${pool}','Pool',encode(extensions.digest('pool-${key}','sha256'),'hex'),null);`);

    await as(owner);
    const event = await call(db,'save_activity',[null,details()]);
    // Only the owned station is listed; the admin pool is not.
    assert.deepEqual((await call(db,'available_stations')).map(s => [s.id,s.activity]),[[own,null]]);
    assert.deepEqual(await call(db,'assign_station',[own,event.id]),
      {assigned:true,station_id:own,activity_id:event.id,previous_activity_id:null});
    assert.equal((await call(db,'available_stations'))[0].activity.id,event.id);
    await assert.rejects(call(db,'assign_station',[pool,event.id]), /station unavailable/);
    // Enrollment and the admin station list stay admin-only.
    await assert.rejects(call(db,'set_station_mode',[own,'ENROLLMENT']), /station manager required/);
    await assert.rejects(call(db,'admin_stations'), /administrator required/);
    // Neither station owner nor event organizer: no removal.
    await as(bob);
    await assert.rejects(call(db,'unassign_station',[own,event.id]), /owner required/);
    // An admin neither lists nor switches a station owned by an organizer.
    await as(admin);
    assert.deepEqual((await call(db,'admin_stations')).stations.map(s => s.id),[pool]);
    await assert.rejects(call(db,'set_station_mode',[own,'ENROLLMENT']), /station manager required/);
    assert.equal((await call(db,'set_station_mode',[pool,'ENROLLMENT'])).mode,'ENROLLMENT');
    await as(null,'anon');
    const assignment = await call(db,'hardware_assignment',[key]);
    assert.equal(assignment.activity_id,event.id); assert.equal(assignment.mode,'EVENT');
  } finally { await db.close(); }
});

test('event scan queue: guarded, private and identical in schema.sql and the migration', async () => {
  const sources = { 'schema.sql': await readFile(schemaUrl,'utf8'), migration: await readFile(singleMigrationUrl,'utf8') };
  for (const [file, sql] of Object.entries(sources)) {
    assert.match(sql, /create table if not exists private\.event_scan_queue/);
    assert.match(sql, /alter table private\.event_scan_queue enable row level security;/);
    assert.match(sql, /revoke all on private\.event_scan_queue from public, anon, authenticated;/);
    assert.doesNotMatch(sql, /grant[^;]*event_scan_queue/i, `${file}: event_scan_queue must never be granted`);
    // The 4 organizer functions: authenticated only; the helper is never granted.
    const anon = grantedTo(sql,'anon'), authenticated = grantedTo(sql,'authenticated');
    for (const signature of SCAN_PUBLIC) {
      assert.ok(authenticated.includes(signature), `${file}: ${signature} granted to authenticated`);
      assert.ok(!anon.includes(signature), `${file}: ${signature} not granted to anon`);
    }
    assert.ok(!`${anon},${authenticated}`.includes('organizer_add_member'), `${file}: organizer_add_member stays private`);
    // Authorization is checked before any read or write.
    for (const name of ['public.activity_scan_queue', 'public.organizer_scan_alerts',
      'public.add_scanned_participant', 'public.link_scanned_card']) {
      const source = fnSource(sql, name);
      assert.match(source.slice(0, source.indexOf('$$')), /security\s+definer\s+set\s+search_path\s*=\s*''/, `${file}: ${name}`);
      const body = source.slice(source.search(/\bbegin\b/i));
      const guard = body.search(/private\.is_organizer\(|auth\.uid\(\) is null/);
      const firstAccess = body.search(/\b(from|update|insert|delete)\b/i);
      assert.ok(guard >= 0 && guard < firstAccess, `${file}: ${name} must check the caller first`);
    }
    // Lock order: event, then the scan row.
    for (const name of ['public.add_scanned_participant', 'public.link_scanned_card']) {
      const source = fnSource(sql, name);
      const eventLock = source.indexOf('from public.activities where id=p_activity_id for update');
      assert.ok(eventLock > 0 && eventLock < source.indexOf('from private.event_scan_queue'), `${file}: ${name} lock order`);
    }
    // Queued after the TEST branch (TEST creates nothing) and after the member branch.
    const checkIn = fnSource(sql, 'public.hardware_check_in');
    const queued = checkIn.indexOf('insert into private.event_scan_queue');
    assert.ok(queued > checkIn.indexOf("if v_act.check_in_mode='TEST'") && queued > checkIn.indexOf('if v_member then'),
      `${file}: hardware_check_in queues only non-members of a STANDARD event`);
    assert.match(fnSource(sql, 'public.hardware_assignment'), /delete from private\.event_scan_queue/);
    assert.match(fnSource(sql, 'public.enroll_card'), /update private\.event_scan_queue set user_id=p_user_id, card_uid=null/);
  }
});

test('event scan queue: unregistered and unknown cards, organizer link and add', async () => {
  const db = new PGlite({extensions:{pgcrypto}});
  const { sudo, as } = sessionOf(db);
  const rowsOf = async (sql, params=[]) => { await db.exec('reset role'); return (await db.query(sql, params)).rows; };
  const carol = '00000000-0000-0000-0000-0000000000e1';
  const dave = '00000000-0000-0000-0000-0000000000e2';
  const erin = '00000000-0000-0000-0000-0000000000e3';
  const own = '00000000-0000-0000-0000-0000000000e4';
  const pool = '00000000-0000-0000-0000-0000000000e5';
  const poolKey = `pool-${key}`;
  const unknownCard = '0A1B2C3D', daveCard = '0D0E0F10', strayCard = 'EE000001', poolCard = 'FF000002';
  const hashOf = async uid => (await rowsOf(`select encode(extensions.digest($1::text,'sha256'),'hex') as h`,[uid]))[0].h;
  try {
    await installAuthStubs(db);
    await db.exec(await readFile(schemaUrl,'utf8'));
    await sudo(`insert into auth.users values ('${owner}'),('${alice}'),('${bob}'),('${admin}'),('${carol}'),('${dave}'),('${erin}');
      insert into private.admins values ('${admin}');
      insert into public.account_usernames(user_id,username) values
        ('${alice}','alice_1'),('${bob}','bob_1'),('${carol}','carol_1'),('${dave}','dave_1'),('${erin}','erin_1');
      insert into public.stations(id,label,device_secret_hash,managed_by) values
        ('${own}','Owned',encode(extensions.digest('${key}','sha256'),'hex'),'${owner}'),
        ('${pool}','Pool',encode(extensions.digest('${poolKey}','sha256'),'hex'),null);`);
    await as(admin); await call(db,'enroll_card',[alice,card]);
    // STANDARD event, window open, capacity 2.
    await as(owner);
    const event = await call(db,'save_activity',[null,details()]);
    const otherEvent = await call(db,'save_activity',[null,details({title:'Other event'})]);
    await call(db,'assign_station',[own,event.id]);
    const queue = async () => { await as(owner); return call(db,'activity_scan_queue',[event.id]); };
    const scan = async (uid, k=key, activityId=event.id) => { await as(null,'anon'); return call(db,'hardware_check_in',[activityId,k,uid]); };

    // 1. A linked card of a non-participant: NOT_REGISTERED, queued with its account, organizer only.
    assert.deepEqual(await scan(card),{checked_in:false,reason:'NOT_REGISTERED'});
    assert.deepEqual(await scan(card),{checked_in:false,reason:'NOT_REGISTERED'});
    let rows = await queue();
    assert.equal(rows.length,1);
    const aliceRow = rows[0];
    assert.equal(aliceRow.kind,'NOT_REGISTERED'); assert.equal(aliceRow.user_id,alice);
    assert.equal(aliceRow.username,'alice_1'); assert.equal(aliceRow.card_uid,null);
    assert.equal(aliceRow.station_label,'Owned'); assert.equal(aliceRow.scan_count,2);
    assert.ok(Date.parse(aliceRow.last_scanned_at) >= Date.parse(aliceRow.first_scanned_at));
    await as(bob);
    await assert.rejects(call(db,'activity_scan_queue',[event.id]), /owner required/);
    await assert.rejects(call(db,'add_scanned_participant',[event.id,aliceRow.id]), /owner required/);
    await assert.rejects(call(db,'link_scanned_card',[event.id,aliceRow.id,'bob_1',true]), /owner required/);

    // 3a. An unknown card: UNKNOWN_CARD, queued with its plain UID.
    assert.deepEqual(await scan(unknownCard.toLowerCase()),{checked_in:false,reason:'UNKNOWN_CARD'});
    rows = await queue();
    const unknownRow = rows.find(r => r.kind === 'UNKNOWN_CARD');
    assert.equal(unknownRow.card_uid,unknownCard); assert.equal(unknownRow.user_id,null); assert.equal(unknownRow.username,null);

    // 8. Alerts: pending=2 on the event, nothing for another organizer.
    await as(owner);
    const alerts = await call(db,'organizer_scan_alerts');
    assert.deepEqual(alerts.map(a => [a.activity_id,a.title,a.pending]),[[event.id,'Campus workshop',2]]);
    assert.ok(Date.parse(alerts[0].last_scanned_at) > 0);
    await as(bob); assert.deepEqual(await call(db,'organizer_scan_alerts'),[]);
    await as(null,'anon'); await assert.rejects(call(db,'organizer_scan_alerts'), /permission denied/);

    // 2. Add, then the next scan records the arrival.
    await as(owner);
    await assert.rejects(call(db,'add_scanned_participant',[event.id,unknownRow.id]), /scan not found/);
    await assert.rejects(call(db,'add_scanned_participant',[otherEvent.id,aliceRow.id]), /scan not found/);
    await assert.rejects(call(db,'add_scanned_participant',[event.id,'00000000-0000-0000-0000-0000000000ff']), /scan not found/);
    assert.deepEqual(await call(db,'add_scanned_participant',[event.id,aliceRow.id]),
      {added:true,activity_id:event.id,user_id:alice});
    assert.deepEqual((await queue()).map(r => r.id),[unknownRow.id]);
    const joined = await rowsOf('select attendance_status from public.participations where activity_id=$1 and user_id=$2',[event.id,alice]);
    assert.equal(joined[0].attendance_status,'JOINED', 'adding does not record the arrival');
    const arrival = await scan(card);
    assert.equal(arrival.checked_in,true); assert.equal(arrival.method,'RFID');

    // 3b. Link only: the card belongs to carol, enrolled by the organizer; the UID is erased.
    await as(owner);
    await assert.rejects(call(db,'link_scanned_card',[otherEvent.id,unknownRow.id,'carol_1',false]), /scan not found/);
    assert.deepEqual(await call(db,'link_scanned_card',[event.id,unknownRow.id,' Carol_1 ',false]),
      {linked:true,user_id:carol,username:'carol_1',registered:false});
    const link = await rowsOf('select user_id, enrolled_by from public.card_links where card_hash=$1',[await hashOf(unknownCard)]);
    assert.deepEqual(link.map(l => [l.user_id,l.enrolled_by]),[[carol,owner]]);
    assert.deepEqual(await scan(unknownCard),{checked_in:false,reason:'NOT_REGISTERED'});
    rows = await queue();
    const carolRow = rows.find(r => r.id === unknownRow.id);
    assert.equal(carolRow.kind,'NOT_REGISTERED'); assert.equal(carolRow.card_uid,null);
    assert.equal(carolRow.user_id,carol); assert.equal(carolRow.username,'carol_1'); assert.equal(carolRow.scan_count,2);
    assert.equal((await rowsOf('select count(*)::int as n from private.event_scan_queue where card_uid is not null'))[0].n,0);

    // 4. Link and register: the next scan records the arrival.
    assert.deepEqual(await scan(daveCard),{checked_in:false,reason:'UNKNOWN_CARD'});
    const daveRow = (await queue()).find(r => r.card_uid === daveCard);
    assert.deepEqual(await call(db,'link_scanned_card',[event.id,daveRow.id,'dave_1',true]),
      {linked:true,user_id:dave,username:'dave_1',registered:true});
    assert.equal((await queue()).some(r => r.id === daveRow.id),false);
    assert.equal((await scan(daveCard)).checked_in,true);
    // Capacity 2 reached (alice, dave): same message as join_activity.
    await as(owner);
    await assert.rejects(call(db,'add_scanned_participant',[event.id,carolRow.id]), /activity is full/);

    // 5. Refused links.
    assert.deepEqual(await scan(strayCard),{checked_in:false,reason:'UNKNOWN_CARD'});
    const strayRow = (await queue()).find(r => r.card_uid === strayCard);
    await as(owner);
    await assert.rejects(call(db,'link_scanned_card',[event.id,strayRow.id,'alice_1',false]), /user already has a card/);
    await assert.rejects(call(db,'link_scanned_card',[event.id,strayRow.id,'nobody_1',false]), /username not found/);
    await assert.rejects(call(db,'link_scanned_card',[event.id,strayRow.id,'erin',false]), /username not found/,
      'no prefix search');
    // Linked by an admin in the meantime: the row shows the account, the organizer can no longer link it.
    await as(admin); await call(db,'enroll_card',[bob,strayCard]);
    const enrolled = (await queue()).find(r => r.id === strayRow.id);
    assert.equal(enrolled.kind,'NOT_REGISTERED'); assert.equal(enrolled.user_id,bob); assert.equal(enrolled.card_uid,null);
    await as(owner);
    await assert.rejects(call(db,'link_scanned_card',[event.id,strayRow.id,'erin_1',false]), /card already linked/);
    // A scan from a station the organizer does not own (admin pool, assigned by an admin).
    await sudo(`insert into public.station_activities(station_id,activity_id,assigned_by) values ('${pool}','${event.id}','${admin}')`);
    assert.deepEqual(await scan(poolCard,poolKey),{checked_in:false,reason:'UNKNOWN_CARD'});
    const poolRow = (await queue()).find(r => r.card_uid === poolCard);
    assert.equal(poolRow.station_label,'Pool');
    await as(owner);
    await assert.rejects(call(db,'link_scanned_card',[event.id,poolRow.id,'erin_1',false]), /station unavailable/);
    assert.equal((await rowsOf('select count(*)::int as n from public.card_links where user_id=$1',[erin]))[0].n,0);

    // 6. TEST mode: nothing is queued.
    await as(admin);
    const trial = await call(db,'save_activity',[null,details({title:'User check',check_in_mode:'TEST',
      check_in_opens_at:null,check_in_closes_at:null})]);
    assert.equal((await call(db,'assign_station',[pool,trial.id])).previous_activity_id,event.id);
    assert.equal((await scan('0BADCAFE',poolKey,trial.id)).checked_in,true);
    assert.equal((await scan(unknownCard,poolKey,trial.id)).checked_in,true);
    assert.equal((await rowsOf('select count(*)::int as n from private.event_scan_queue where activity_id=$1',[trial.id]))[0].n,0);

    // 7. Purge: a COMPLETED event loses its scans at the next device poll.
    const pending = async () => (await rowsOf('select count(*)::int as n from private.event_scan_queue where activity_id=$1',[event.id]))[0].n;
    assert.ok(await pending() > 0);
    await as(owner); await call(db,'set_activity_state',[event.id,'COMPLETED']);
    await as(null,'anon'); await call(db,'hardware_assignment',[key]);
    assert.equal(await pending(),0);
    await as(owner); assert.deepEqual(await call(db,'organizer_scan_alerts'),[]);
    assert.deepEqual(await call(db,'activity_scan_queue',[event.id]),[]);

    // 9. Rights: no table privilege, the 4 functions closed to anon, the helper closed to all.
    await db.exec('reset role');
    const can = async (role, fn) => (await db.query(
      'select has_function_privilege($1::name,$2::text,\'execute\') as ok',[role,fn])).rows[0].ok;
    for (const role of ['anon','authenticated']) {
      const table = (await db.query(
        'select has_table_privilege($1::name,\'private.event_scan_queue\',\'select,insert,update,delete\') as ok',[role])).rows[0].ok;
      assert.equal(table,false, `${role} must not touch private.event_scan_queue`);
      assert.equal(await can(role,'private.organizer_add_member(uuid,uuid)'),false);
    }
    for (const fn of SCAN_PUBLIC) {
      assert.equal(await can('anon',fn),false, fn);
      assert.equal(await can('authenticated',fn),true, fn);
    }
    await as(alice);
    await assert.rejects(db.query('select * from private.event_scan_queue'));
  } finally { await db.close(); }
});
