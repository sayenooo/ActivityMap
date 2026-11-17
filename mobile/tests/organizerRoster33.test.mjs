import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchOrganizerRoster, rosterPage } from '../organizerRoster33.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../OrganizerPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const person = (id, status='JOINED', left=null) => ({
  user_id: id, left_at: left, attendance_status: status,
});
const people = [
  person('A1B2C3D4-1111-4000-8000-111111111111'),
  person('E5F6A7B8-2222-4000-8000-222222222222', 'CHECKED_IN'),
  person('A1B2C3D5-3333-4000-8000-333333333333'),
  person('B9C8D7E6-4444-4000-8000-444444444444', 'CHECKED_IN', '2026-11-18T10:00:00Z'),
];

test('search matches a displayed 8-character prefix without retrieving personal names', () => {
  const result = searchOrganizerRoster(people, 'active', ' a1b2c3d4 ');
  assert.equal(result.totalInView, 3);
  assert.deepEqual(result.matches.map(p => p.user_id), [people[0].user_id]);
  assert.deepEqual(searchOrganizerRoster(people, 'active', people[2].user_id.toLowerCase()).matches, [people[2]]);
  assert.equal(searchOrganizerRoster(people, 'active', 'irrelevant').matches.length, 0);
  assert.equal(searchOrganizerRoster(people, 'active', 'x'.repeat(37)).matches.length, 0);
  assert.deepEqual(people.map(p => p.user_id), [
    'A1B2C3D4-1111-4000-8000-111111111111',
    'E5F6A7B8-2222-4000-8000-222222222222',
    'A1B2C3D5-3333-4000-8000-333333333333',
    'B9C8D7E6-4444-4000-8000-444444444444',
  ]);
});

test('roster view filters apply before ID search; departed users cannot appear in Awaiting', () => {
  assert.deepEqual(searchOrganizerRoster(people, 'awaiting', '').matches.map(p => p.user_id),
    [people[0].user_id, people[2].user_id]);
  assert.deepEqual(searchOrganizerRoster(people, 'checked_in', '').matches.map(p => p.user_id),
    [people[1].user_id]);
  assert.deepEqual(searchOrganizerRoster(people, 'left', '').matches.map(p => p.user_id),
    [people[3].user_id]);
  assert.equal(searchOrganizerRoster(people, 'awaiting', 'B9C8').matches.length, 0);
  assert.equal(searchOrganizerRoster(people, 'all', 'B9C8').matches.length, 1);
});

test('paging is bounded by requested page size and does not mutate full roster', () => {
  const list = Array.from({ length: 31 }, (_, i) => person(String(i)));
  assert.equal(rosterPage(list, 12).length, 12);
  assert.equal(rosterPage(list, 24).length, 24);
  assert.equal(rosterPage(list, 36).length, 31);
  assert.deepEqual(rosterPage(list, -12), []);
  assert.deepEqual(rosterPage(list, 12.5), []);
  assert.deepEqual(rosterPage(list, Number.NaN), []);
  assert.equal(list.length, 31);
  assert.notEqual(rosterPage(list, 31), list);
});

test('Organizer Roster v33.0 uses only the authorized roster and resets on event changes', () => {
  assert.ok(panel.includes('Organizer Roster v33.0'));
  assert.ok(panel.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(panel.includes('const [rosterQuery, setRosterQuery] = useState(\'\')'));
  assert.ok(panel.includes('const [rosterLimit, setRosterLimit] = useState(12)'));
  assert.ok(panel.includes('searchOrganizerRoster(attendance, attendanceView, rosterQuery)'));
  assert.ok(panel.includes('rosterPage(matchedRoster.matches, rosterLimit)'));
  assert.ok(panel.includes('setRosterQuery(\'\');'));
  assert.ok(panel.includes('setRosterLimit(12);'));
  assert.ok(panel.includes("setAttendanceView(checkInOpen ? 'awaiting' : 'active')"));
  assert.ok(panel.includes('setShowRoster(checkInOpen)'));
  assert.ok(panel.includes('detailsRequestId.current !== requestId'));
  assert.ok(panel.includes('detailsRequestId.current += 1'));
});

test('search and paging controls stay inside expanded roster, not in public Explore', () => {
  const start = panel.indexOf('    {selected && <View style={styles.editor}>');
  const end = panel.indexOf('    {draft && <View style={styles.editor}>');
  const management = panel.slice(start, end);
  assert.ok(start > 0 && end > start);
  assert.ok(management.includes('{showRoster && attendanceLoaded && <>'));
  assert.ok(management.includes('accessibilityLabel="Search participant ID"'));
  assert.ok(management.includes('maxLength={36}'));
  assert.ok(management.includes('Search uses participant ID only; names are not provided by attendance.'));
  assert.ok(management.includes('accessibilityLabel="Clear participant search"'));
  assert.ok(management.includes('setRosterQuery(value); setRosterLimit(12);'));
  assert.ok(management.includes('visibleAttendance.map(person =>'));
  assert.ok(management.includes('accessibilityLabel="Show more participants"'));
  assert.ok(management.includes('setRosterLimit(current => current + 12)'));
  assert.ok(management.includes('No matching participant IDs.'));
  assert.ok(management.includes('No one waiting for check-in.'));
  assert.ok(management.includes('Manually confirm arrival'));
  assert.ok(management.includes("person.left_at === null && person.attendance_status === 'JOINED' && canCheckIn"));
  assert.ok(management.includes('onPress={() => confirmArrival(person)}'));
});

test('new helpers never bypass check-in authorization or fetch identity data', () => {
  const helper = read('../organizerRoster33.ts');
  const attendance = read('../organizerAttendance.ts');
  assert.ok(helper.includes("filterOrganizerAttendance(attendees, view)"));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('request('));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(attendance.includes("person.left_at !== null"));
  assert.ok(panel.includes('const canCheckIn = organizerCheckInOpen(selected, clock)'));
  assert.ok(panel.includes("request('/activities/' + selected.id + '/attendance/' + person.user_id, token, 'POST')"));
  assert.ok(launcher.includes("$expectedRosterMarker = 'Organizer Roster v33.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER ROSTER'));
});
