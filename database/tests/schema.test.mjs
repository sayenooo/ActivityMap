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
      insert into public.stations(id,label,device_secret_hash) values ('${station}','Station 01',encode(extensions.digest('${key}','sha256'),'hex'));`);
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
    await t.test('only owner assigns a station; several own events share it; another organizer cannot join', async () => {
      await as(bob); await assert.rejects(call('assign_station',[station,event.id]), /owner required/);
      await as(owner); await call('assign_station',[station,event.id]);
      assert.deepEqual((await call('assign_station',[station,second.id])).activity_ids,[event.id,second.id]);
      // Assigning again is idempotent and keeps the order.
      assert.deepEqual((await call('assign_station',[station,event.id])).activity_ids,[event.id,second.id]);
      await as(bob); await assert.rejects(call('assign_station',[station,bobEvent.id]), /another active event/);
      // The station manager (any admin while managed_by is null) may add its own event next to another organizer's.
      await as(admin);
      const adminEvent = await call('save_activity',[null,details({title:'Admin event'})]);
      assert.deepEqual((await call('assign_station',[station,adminEvent.id])).activity_ids,[event.id,second.id,adminEvent.id]);
      await call('unassign_station',[station,adminEvent.id]);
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
      await sudo(`update public.stations set managed_by=null where id='${station}'`);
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
    await t.test('station reuse: a removed event is refused, the remaining one is accepted', async () => {
      await as(owner); await call('unassign_station',[station,event.id]);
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
      await sudo(`insert into public.stations(id,label,device_secret_hash) values ('${lateStation}','Station 02',encode(extensions.digest('${lateKey}','sha256'),'hex'))`);
      await as(owner);
      const long = await call('save_activity',[null,details({title:'Long window',check_in_closes_at:iso(48*60)})]);
      const other = await call('save_activity',[null,details({title:'Other event'})]);
      await as(alice); await call('join_activity',[long.id]);
      await as(bob); await call('join_activity',[long.id]);
      await sudo(`update public.activities set start_at=now()-interval '3 hours',end_at=now()-interval '2 hours' where id='${long.id}'`);
      const listed = async () => (await call('available_stations')).find(s=>s.id===lateStation);
      await as(owner);
      await call('assign_station',[lateStation,long.id]);
      assert.equal((await listed()).available,true, 'the organizer may add another own event');
      await as(bob);
      assert.equal((await listed()).available,false);
      await assert.rejects(call('assign_station',[lateStation,bobEvent.id]), /another active event/);
      await as(owner);
      assert.equal((await call('manual_check_in',[long.id,bob])).method,'MANUAL');
      await as(null,'anon');
      assert.equal((await call('hardware_assignment',[lateKey])).check_in_open,true);
      assert.equal((await call('hardware_check_in',[long.id,lateKey,card])).checked_in,true);
      await sudo(`update public.activities set check_in_opens_at=now()-interval '2 hours',check_in_closes_at=now()-interval '1 hour' where id='${long.id}'`);
      await as(bob);
      assert.equal((await listed()).available,true, 'a finished event no longer holds the station');
      await as(owner);
      await assert.rejects(call('assign_station',[lateStation,long.id]), /event not eligible/);
      await call('assign_station',[lateStation,other.id]);
    });

    const multiStation = '00000000-0000-0000-0000-000000000007';
    const multiKey = 'multi-device-key-with-more-than-32-characters';
    let morning, evening;
    await t.test('one scan checks in every live event of the station where the holder is registered', async () => {
      await sudo(`insert into public.stations(id,label,device_secret_hash) values ('${multiStation}','Station 03',encode(extensions.digest('${multiKey}','sha256'),'hex'))`);
      await as(null,'anon');
      let assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,null); assert.equal(assignment.title,null);
      assert.equal(assignment.check_in_open,false); assert.deepEqual(assignment.events,[]);

      await as(owner);
      morning = await call('save_activity',[null,details({title:'Morning'})]);
      evening = await call('save_activity',[null,details({title:'Evening'})]);
      assert.equal(morning.check_in_mode,'STANDARD');
      await call('assign_station',[multiStation,morning.id]);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,morning.id); assert.equal(assignment.title,'Morning');
      await as(owner); await call('assign_station',[multiStation,evening.id]);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.title,'2 events');
      assert.equal(assignment.activity_id,morning.id, 'the first event stays the device activity');
      assert.equal(assignment.check_in_open,true);
      assert.deepEqual(assignment.events.map(e => [e.id,e.check_in_mode,e.check_in_open]),
        [[morning.id,'STANDARD',true],[evening.id,'STANDARD',true]]);

      // Registered to both, both windows open: one scan, two arrivals.
      await as(alice); await call('join_activity',[morning.id]); await call('join_activity',[evening.id]);
      await as(null,'anon');
      const first = await call('hardware_check_in',[morning.id,multiKey,card]);
      assert.equal(first.checked_in,true); assert.equal(first.duplicate,false); assert.equal(first.activity_id,morning.id);
      assert.deepEqual(first.accepted,[{activity_id:morning.id,recorded:true,duplicate:false},
        {activity_id:evening.id,recorded:true,duplicate:false}]);
      const rows = await rowsOf(`select attendance_status, station_id from public.participations
        where user_id=$1 and activity_id in ($2,$3)`,[alice,morning.id,evening.id]);
      assert.equal(rows.length,2);
      for (const row of rows) { assert.equal(row.attendance_status,'CHECKED_IN'); assert.equal(row.station_id,multiStation); }
      // Any live event of the station is accepted as the device activity_id.
      await as(null,'anon');
      const repeat = await call('hardware_check_in',[evening.id,multiKey,card]);
      assert.equal(repeat.checked_in,true); assert.equal(repeat.duplicate,true);

      // Registered only where the window is closed: the precise refusal.
      await as(bob); await call('join_activity',[evening.id]);
      await sudo(`update public.activities set check_in_opens_at=now()-interval '2 hours',
        check_in_closes_at=now()-interval '1 hour' where id='${evening.id}'`);
      await as(null,'anon');
      assert.deepEqual((await call('hardware_assignment',[multiKey])).events.map(e => e.check_in_open),[true,false]);
      await assert.rejects(call('hardware_check_in',[morning.id,multiKey,newCard]), /check-in window is closed/);
      assert.deepEqual(await call('hardware_check_in',[morning.id,multiKey,ownerCard]),
        {checked_in:false,reason:'NOT_REGISTERED'});
      assert.deepEqual(await call('hardware_check_in',[morning.id,multiKey,'DEADBEEF']),
        {checked_in:false,reason:'UNKNOWN_CARD'});

      // Enrollment mode still wins over every event.
      await as(admin); await call('set_station_mode',[multiStation,'ENROLLMENT']);
      await as(null,'anon');
      assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.mode,'ENROLLMENT'); assert.equal(assignment.check_in_open,false);
      await assert.rejects(call('hardware_check_in',[morning.id,multiKey,card]), /station in enrollment mode/);
      await as(admin); await call('set_station_mode',[multiStation,'EVENT']);
    });
    await t.test('available stations, admin view and event removal', async () => {
      const find = async () => (await call('available_stations')).find(s => s.id === multiStation);
      await as(owner);
      let row = await find();
      assert.equal(row.available,true); assert.equal(row.activity_id,morning.id);
      assert.deepEqual(row.activities.map(e => [e.id,e.title,e.check_in_mode,e.mine]),
        [[morning.id,'Morning','STANDARD',true],[evening.id,'Evening','STANDARD',true]]);
      await as(bob);
      row = await find();
      assert.equal(row.available,false); assert.deepEqual(row.activities.map(e => e.mine),[false,false]);
      await as(admin);
      assert.equal((await find()).available,true, 'the station manager may always add an event');
      const adminRow = (await call('admin_stations')).stations.find(s => s.id === multiStation);
      assert.equal(adminRow.activity_id,morning.id); assert.equal(adminRow.activity_title,'Morning');
      assert.deepEqual(adminRow.activities.map(e => [e.id,e.check_in_mode,e.organizer_is_me]),
        [[morning.id,'STANDARD',false],[evening.id,'STANDARD',false]]);

      // Only the event organizer or the station manager removes an event.
      await as(bob);
      await assert.rejects(call('unassign_station',[multiStation,morning.id]), /owner required/);
      await assert.rejects(call('unassign_station',['00000000-0000-0000-0000-0000000000ff',morning.id]), /station unavailable/);
      await as(admin);
      assert.deepEqual(await call('unassign_station',[multiStation,morning.id]),
        {unassigned:true,station_id:multiStation,activity_id:morning.id});
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[morning.id,multiKey,card]), /stale assignment/);
      const assignment = await call('hardware_assignment',[multiKey]);
      assert.equal(assignment.activity_id,evening.id); assert.equal(assignment.title,'Evening');
      await as(owner);
      await assert.rejects(call('unassign_station',[multiStation,morning.id]), /assignment not found/);
      await call('unassign_station',[multiStation,evening.id]);
      assert.deepEqual((await find()).activities,[]);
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
      assert.equal(assignment.events[0].check_in_mode,'TEST');

      // Unknown card: accepted, nothing written, no participation or card link created.
      const unknown = await call('hardware_check_in',[trial.id,testKey,'0BADCAFE']);
      assert.equal(unknown.checked_in,true); assert.equal(unknown.duplicate,false); assert.equal(unknown.activity_id,trial.id);
      assert.deepEqual(unknown.accepted,[{activity_id:trial.id,recorded:false,duplicate:false}]);
      assert.deepEqual(await counts(),before);
      // Linked card of a non-participant: accepted without writing.
      await as(null,'anon');
      const stranger = await call('hardware_check_in',[trial.id,testKey,ownerCard]);
      assert.equal(stranger.checked_in,true); assert.equal(stranger.accepted[0].recorded,false);
      assert.deepEqual(await counts(),before);
      // A participant gets an attendance record.
      await as(alice); await call('join_activity',[trial.id]);
      await as(null,'anon');
      const arrival = await call('hardware_check_in',[trial.id,testKey,card]);
      assert.equal(arrival.checked_in,true); assert.equal(arrival.attendance_status,'CHECKED_IN');
      assert.equal(arrival.method,'RFID'); assert.equal(arrival.accepted[0].recorded,true);
      // Manual arrival has no window either.
      await as(bob); await call('join_activity',[trial.id]);
      await as(admin); assert.equal((await call('manual_check_in',[trial.id,bob])).method,'MANUAL');

      // Still accepted after end_at while ACTIVE.
      const trial2 = await call('save_activity',[null,userCheck({title:'User check 2'})]);
      await call('assign_station',[testStation,trial2.id]);
      await sudo(`update public.activities set start_at=now()-interval '3 hours',end_at=now()-interval '2 hours' where id='${trial.id}'`);
      await as(null,'anon');
      assert.equal((await call('hardware_check_in',[trial.id,testKey,'0BADCAFE'])).checked_in,true);
      assignment = await call('hardware_assignment',[testKey]);
      assert.equal(assignment.check_in_open,true); assert.equal(assignment.title,'2 events');

      // COMPLETED or hidden: the event leaves the station.
      await as(admin); await call('set_activity_state',[trial2.id,'COMPLETED']);
      await as(null,'anon');
      await assert.rejects(call('hardware_check_in',[trial2.id,testKey,card]), /stale assignment/);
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
  // ones redefined later by 20261203_checkin_no_limits.sql or 20261203_station_multi_events.sql.
  const normalize = source => source.replace(/^create\s+(?:or\s+replace\s+)?function/i, 'create function').replace(/\s+/g, ' ');
  const redefinedLater = ['public.hardware_assignment', 'public.hardware_check_in', 'public.admin_stations'];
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

test('station multi-events: migration matches schema.sql, replays after the 03/12 migrations and moves assignments', async () => {
  const schema = await readFile(schemaUrl,'utf8');
  const migration = await readFile(multiMigrationUrl,'utf8');
  for (const name of MULTI_CHANGED) {
    for (const [file, sql] of [['schema.sql', schema], ['migration', migration]]) {
      const source = fnSource(sql, name);
      assert.match(source.slice(0, source.indexOf('$$')), /security\s+definer\s+set\s+search_path\s*=\s*''/,
        `${file}: ${name} must be security definer with an empty search_path`);
    }
    assert.equal(normalizeFn(fnSource(migration, name)), normalizeFn(fnSource(schema, name)),
      `${name} differs between schema.sql and the migration`);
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
  assert.match(schema, /-- Legacy: always null since 20261203_station_multi_events; links live in public\.station_activities\./);
});
