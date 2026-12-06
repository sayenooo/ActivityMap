import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  summarizeOrganizerAttendance, filterOrganizerAttendance,
} from '../organizerAttendance.ts';

const person = (user_id, attendance_status = 'JOINED', left_at = null) =>
  ({ user_id, attendance_status, left_at, joined_at: '2026-11-17T12:00:00Z',
    checked_in_at: attendance_status === 'CHECKED_IN' ? '2026-11-17T12:20:00Z' : null,
    check_in_method: attendance_status === 'CHECKED_IN' ? 'MANUAL' : null });
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const organizer = read('../OrganizerPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('summary separates attending, checked-in and departed participants without double counting', () => {
  const people = [
    person('a'), person('b', 'CHECKED_IN'), person('c', 'CHECKED_IN'),
    person('d', 'CHECKED_IN', '2026-11-17T13:00:00Z'),
    person('e', 'JOINED', '2026-11-17T13:20:00Z'),
  ];
  assert.deepEqual(summarizeOrganizerAttendance(people),
    { active: 3, awaiting: 1, checkedIn: 2, left: 2, total: 5 });
  assert.equal(people.length, 5);
});

test('zero roster is a true zero summary only after the successful attendance fetch', () => {
  assert.deepEqual(summarizeOrganizerAttendance([]),
    { active: 0, awaiting: 0, checkedIn: 0, left: 0, total: 0 });
  assert.ok(organizer.includes('const [attendanceLoaded, setAttendanceLoaded] = useState(false)'));
  assert.ok(organizer.includes('setAttendanceLoaded(attendanceOk)'));
  assert.ok(organizer.includes('const attendanceOk = attendeeResult.status ==='));
  assert.ok(organizer.includes('!loadingDetails && !attendanceLoaded'));
  assert.ok(organizer.includes('Attendance unavailable. Refresh attendance / stations to retry.'));
});

test('all five roster views keep consistent rows and never mutate server data', () => {
  const people = [person('a'),person('b','CHECKED_IN'),
    person('c','JOINED','2026-11-17T14:00:00Z'),
    person('d','CHECKED_IN','2026-11-17T14:00:00Z')];
  const ids = view => filterOrganizerAttendance(people,view).map(p=>p.user_id);
  assert.deepEqual(ids('active'),['a','b']);
  assert.deepEqual(ids('awaiting'),['a']);
  assert.deepEqual(ids('checked_in'),['b']);
  assert.deepEqual(ids('left'),['c','d']);
  assert.deepEqual(ids('all'),['a','b','c','d']);
  assert.equal(people.length, 4);
  assert.deepEqual(people.map(p=>p.user_id), ['a','b','c','d']);
  assert.notEqual(filterOrganizerAttendance(people,'all'),people);
});

test('Organizer Dashboard 28.0 keeps manage/confirm-arrival flows and readable filters', () => {
  assert.ok(organizer.includes('Organizer Dashboard v28.0'));
  assert.ok(organizer.includes('summarizeOrganizerAttendance(attendance)'));
  assert.ok(organizer.includes('searchOrganizerRoster(attendance, attendanceView, rosterQuery, rosterNames)'));
  assert.ok(organizer.includes("useState<AttendanceView>('active')"));
  assert.ok(organizer.includes('setAttendanceView(view)'));
  assert.ok(organizer.includes("['active', 'Active']"));
  assert.ok(organizer.includes("['awaiting', 'Awaiting']"));
  assert.ok(organizer.includes("['checked_in', 'Checked in']"));
  assert.ok(organizer.includes("['left', 'Left']"));
  assert.ok(organizer.includes("['all', 'All']"));
  assert.ok(organizer.includes('accessibilityState={{ selected: attendanceView === view }}'));
  assert.ok(organizer.includes('attendanceSummary.checkedIn'));
  assert.ok(organizer.includes('Counts show registration records, not free spaces or capacity.'));
  assert.ok(organizer.includes('visibleAttendance.map(person =>'));
  assert.ok(organizer.includes("person.user_id.slice(0, 8)"));
  assert.ok(organizer.includes('Manually confirm arrival'));
  assert.ok(organizer.includes("'/attendance/' + person.user_id, token, 'POST'"));
  assert.ok(organizer.includes('Refresh attendance / stations'));
  assert.ok(organizer.includes('You have no check-in station yet. Ask an admin to assign one to your account.'));
  assert.ok(organizer.includes('Station status unavailable. Refresh to retry.'));
  assert.ok(launcher.includes("$expectedOrganizerMarker = 'Organizer Dashboard v28.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER DASHBOARD'));
});

test('attendance summary is client-only and cannot view private roster from another event', () => {
  const helper = read('../organizerAttendance.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(organizer.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(organizer.includes('detailsRequestId.current !== requestId'));
  assert.ok(organizer.includes("if (selectedId !== activity.id) {"));
  assert.ok(organizer.includes("setAttendanceView(checkInOpen ? 'awaiting' : 'active')"),
    'switching events should prioritize arrivals only during valid check-in');
});
