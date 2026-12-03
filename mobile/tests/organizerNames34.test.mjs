import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { authorizedRosterNames, rosterDisplayName } from '../organizerNames34.ts';
import { searchOrganizerRoster } from '../organizerRoster33.ts';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const panel = read('../OrganizerPanel.tsx');
const api = read('../../backend/app/main.py');
const sql = read('../../database/updates/activity_members_rpc.sql');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

const anna = '11111111-1111-4111-8111-111111111111';
const mark = '22222222-2222-4222-8222-222222222222';
const departed = '33333333-3333-4333-8333-333333333333';
const organizer = '44444444-4444-4444-8444-444444444444';
const person = (user_id, left_at = null, attendance_status = 'JOINED') =>
  ({ user_id, left_at, attendance_status });
const attendance = [
  person(anna), person(mark, null, 'CHECKED_IN'),
  person(departed, '2026-11-18T10:00:00Z'),
];

test('only active roster members with participant role receive server-authorized names', () => {
  const members = [
    { user_id: anna, display_name: 'Ana María', role: 'Participant', email: 'private@example.com' },
    { user_id: mark, display_name: 'Mark Lee', role: 'Participant' },
    { user_id: departed, display_name: 'Former Member', role: 'Participant' },
    { user_id: organizer, display_name: 'Organizer', role: 'Organizer' },
  ];
  const names = authorizedRosterNames(attendance, members);
  assert.equal(names[anna], 'Ana María');
  assert.equal(names[mark], 'Mark Lee');
  assert.equal(rosterDisplayName(anna, names), 'Ana María');
  assert.equal(rosterDisplayName(departed, names), null);
  assert.equal(rosterDisplayName(organizer, names), null);
  assert.equal(JSON.stringify(names).includes('private@example.com'), false);
  assert.deepEqual(Object.keys(names).sort(), [anna, mark].sort());
});

test('no authorization, malformed names, control characters and unknown IDs fail closed', () => {
  assert.equal(Object.keys(authorizedRosterNames(attendance, null)).length, 0);
  assert.equal(Object.keys(authorizedRosterNames(attendance, {data:'not a list'})).length, 0);
  const bad = [
    {user_id: anna, role:'Organizer', display_name:'Wrong role'},
    {user_id: anna, role:'Participant', display_name:''},
    {user_id: anna, role:'Participant', display_name:'\u0000Name'},
    {user_id: mark, role:'Participant', display_name:'a'.repeat(81)},
    {user_id: 'not-a-uuid', role:'Participant', display_name:'Stranger'},
    {user_id: organizer, role:'Participant', display_name:'Not in roster'},
    {user_id: departed, role:'Participant', display_name:'Departed user'},
  ];
  const names = authorizedRosterNames(attendance, bad);
  assert.equal(Object.keys(names).length, 0);
  assert.equal(rosterDisplayName(anna, names), null);
});

test('member directory is capped at 100 and duplicate entries cannot overwrite names', () => {
  const duplicate = [
    {user_id: anna, display_name:'First', role:'Participant'},
    {user_id: anna, display_name:'Spoof', role:'Participant'},
  ];
  assert.equal(authorizedRosterNames(attendance, duplicate)[anna], 'First');
  const strangers = Array.from({length:100}, () => ({
    user_id: organizer, role:'Participant', display_name:'Other',
  }));
  strangers.push({user_id: anna, role:'Participant', display_name:'After limit'});
  assert.equal(Object.keys(authorizedRosterNames(attendance, strangers)).length, 0);
});

test('name and ID searches preserve existing attendance filters and fallback', () => {
  const names = authorizedRosterNames(attendance, [
    {user_id: anna, display_name:'Ana María', role:'Participant'},
    {user_id: mark, display_name:'Mark Lee', role:'Participant'},
  ]);
  const find = (view, query, map = names) =>
    searchOrganizerRoster(attendance, view, query, map).matches.map(p => p.user_id);
  assert.deepEqual(find('active','ana'),[anna]);
  assert.deepEqual(find('active','marIa ana'),[anna]);
  assert.deepEqual(find('awaiting','ana'),[anna]);
  assert.deepEqual(find('checked_in','ana'),[]);
  assert.deepEqual(find('checked_in','lee'),[mark]);
  assert.deepEqual(find('all',anna.slice(0,8)),[anna]);
  assert.deepEqual(find('active','ana',{}),[]);
  assert.deepEqual(find('all','former member'),[]);
  assert.deepEqual(find('all','x'.repeat(81)),[]);
  assert.equal(attendance.length,3);
});

test('Organizer Names v34.0 uses the existing secure member directory with fallback IDs', () => {
  assert.ok(panel.includes('Organizer Names v34.0'));
  assert.ok(panel.includes("request<unknown>('/activities/' + activity.id + '/members', token)"));
  assert.ok(panel.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(panel.includes('detailsRequestId.current !== requestId'));
  assert.ok(panel.includes('setRosterDirectory(null); setRosterNamesAvailable(false)'));
  assert.ok(panel.includes('authorizedRosterNames(attendance, rosterDirectory)'));
  assert.ok(panel.includes('searchOrganizerRoster(attendance, attendanceView, rosterQuery, rosterNames)'));
  assert.ok(panel.includes('rosterDisplayName(person.user_id, rosterNames)'));
  assert.ok(panel.includes('person.user_id.slice(0, 8)'));
  assert.ok(panel.includes('Names unavailable for this event; participant IDs are shown.'));
  assert.ok(panel.includes('accessibilityLabel="Search participant name or ID"'));
  assert.ok(panel.includes('maxLength={80}'));
  assert.ok(panel.includes('No matching participants.'));
  assert.ok(launcher.includes("$expectedRosterNamesMarker = 'Organizer Names v34.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER NAMES'));
});

test('slow or denied member lookup never delays attendance and check-in', () => {
  const open = panel.slice(panel.indexOf('  async function showDetails(activity: ManagedActivity)'),
    panel.indexOf('  // Organizer Navigation v29.0:'));
  const memberCall = open.indexOf("void request<unknown>('/activities/' + activity.id + '/members', token)");
  const attendanceBatch = open.indexOf('const [attendeeResult, stationResult] = await Promise.allSettled([');
  assert.ok(memberCall >= 0 && attendanceBatch > memberCall);
  assert.ok(!open.includes('memberResult] = await Promise.allSettled'));
  assert.ok(open.includes('.catch(() => {'));
  assert.ok(open.includes('if (!current324()) return;'));
  assert.ok(open.includes('epoch:managementEpoch314.current,requestId:detailsRequestId.current'));
  assert.ok(open.includes('setRosterDirectory(null)'));
  assert.ok(open.includes('setRosterNamesAvailable(false)'));
  assert.ok(open.includes('setAttendanceLoaded(attendanceOk)'));
});

test('names remain private by server role and chat access, not client authorization guesses', () => {
  assert.ok(api.includes("rpc('activity_members', {'p_activity_id': str(activity_id)}, user.token)"));
  assert.ok(api.includes("response.headers['Cache-Control'] = 'no-store'"));
  assert.ok(sql.includes('not private.chat_readable(p_activity_id)'));
  assert.ok(sql.includes('limit 100'));
  assert.ok(sql.includes('p.left_at is null'));
  assert.ok(sql.includes("u.raw_user_meta_data->>'display_name'"));
  assert.ok(!sql.includes("'email',"));
  assert.ok(!sql.includes("'phone',"));
  assert.ok(!panel.includes("request('/users/"));
  assert.ok(!panel.includes('supabase.auth.admin'));
  const src = read('../organizerNames34.ts');
  assert.ok(!src.includes('fetch('));
  assert.ok(!src.includes('SecureStore'));
});
