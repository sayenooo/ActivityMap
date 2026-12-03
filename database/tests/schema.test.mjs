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

  // No drift: every function body of the migration is the one of the baseline.
  const normalize = source => source.replace(/^create\s+(?:or\s+replace\s+)?function/i, 'create function').replace(/\s+/g, ' ');
  for (const name of [...STATION_NEW, ...STATION_CHANGED]) {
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
