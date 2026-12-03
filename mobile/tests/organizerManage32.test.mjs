import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { organizerCheckInOpen } from '../organizerManage.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../OrganizerPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const at = time => Date.parse('2026-11-20T' + time + ':00Z');
const event = (changes = {}) => ({
  status: 'ACTIVE',
  attendance_enabled: true,
  start_at: '2026-11-20T10:00:00Z',
  end_at: '2026-11-20T11:00:00Z',
  check_in_opens_at: '2026-11-20T09:45:00Z',
  check_in_closes_at: '2026-11-20T10:30:00Z',
  ...changes,
});

test('arrival roster is expanded only during the real configured check-in window', () => {
  assert.equal(organizerCheckInOpen(event(), at('09:44')), false);
  assert.equal(organizerCheckInOpen(event(), at('09:45')), true);
  assert.equal(organizerCheckInOpen(event(), at('10:00')), true);
  assert.equal(organizerCheckInOpen(event(), at('10:29')), true);
  assert.equal(organizerCheckInOpen(event(), at('10:30')), false);
  assert.equal(organizerCheckInOpen(event(), NaN), false);
});

test('only the configured window limits check-in, even beyond the event end', () => {
  assert.equal(organizerCheckInOpen(event({check_in_opens_at:'2026-11-20T09:00:00Z'}), at('09:30')), true);
  assert.equal(organizerCheckInOpen(event({check_in_closes_at:'2026-11-20T10:55:00Z'}), at('10:31')), true);
  assert.equal(organizerCheckInOpen(event({end_at:'2026-11-20T10:12:00Z'}), at('10:12')), true);
  assert.equal(organizerCheckInOpen(event({check_in_closes_at:'2026-11-22T10:00:00Z'}), Date.parse('2026-11-21T12:00:00Z')), true);
  assert.equal(organizerCheckInOpen(event({check_in_opens_at:'2026-11-20T09:50:00Z'}), at('09:49')), false);
  assert.equal(organizerCheckInOpen(event({check_in_closes_at:'2026-11-20T10:15:00Z'}), at('10:15')), false);
});

test('cancelled, completed, disabled, invalid or incomplete schedules cannot imply check-in', () => {
  assert.equal(organizerCheckInOpen(null, at('10:00')), false);
  assert.equal(organizerCheckInOpen(undefined, at('10:00')), false);
  for (const modified of [
    {status:'CANCELLED'}, {status:'COMPLETED'}, {attendance_enabled:false},
    {start_at:'bad'}, {end_at:'bad'}, {check_in_opens_at:null},
    {check_in_closes_at:'bad'},
    {end_at:'2026-11-20T09:30:00Z'},
    {check_in_opens_at:'2026-11-20T10:31:00Z'},
  ]) {
    assert.equal(organizerCheckInOpen(event(modified),at('10:00')),false);
  }
});

test('test-mode events have no window and stay open while ACTIVE, even after the end', () => {
  const testEvent = changes => event({
    check_in_mode: 'TEST', check_in_opens_at: null, check_in_closes_at: null, ...changes,
  });
  assert.equal(organizerCheckInOpen(testEvent(), at('08:00')), true);
  assert.equal(organizerCheckInOpen(testEvent(), Date.parse('2026-11-25T12:00:00Z')), true);
  assert.equal(organizerCheckInOpen(testEvent({status:'COMPLETED'}), at('10:00')), false);
  assert.equal(organizerCheckInOpen(testEvent({status:'CANCELLED'}), at('10:00')), false);
  assert.equal(organizerCheckInOpen(testEvent({attendance_enabled:false}), at('10:00')), false);
});

test('standard mode keeps the configured window', () => {
  assert.equal(organizerCheckInOpen(event({check_in_mode:'STANDARD'}), at('10:00')), true);
  assert.equal(organizerCheckInOpen(event({check_in_mode:'STANDARD'}), at('10:30')), false);
  assert.equal(organizerCheckInOpen(event({check_in_mode:'STANDARD',
    check_in_opens_at:null, check_in_closes_at:null}), at('10:00')), false);
});

test('Manage shows summary immediately, hides long participant list until requested', () => {
  const managementStart = panel.indexOf('    {selected && <View style={styles.editor}>');
  const managementEnd = panel.indexOf('    {draft && <View style={styles.editor}>');
  const management = panel.slice(managementStart, managementEnd);
  assert.ok(managementStart > 0 && managementEnd > managementStart);
  assert.ok(panel.includes('Compact Manage v32.0'));
  assert.ok(panel.includes('const [showRoster, setShowRoster] = useState(false)'));
  assert.ok(panel.includes('const checkInOpen = organizerCheckInOpen(activity, Date.now())'));
  assert.ok(panel.includes('setShowRoster(checkInOpen)'));
  assert.ok(panel.includes("setAttendanceView(checkInOpen ? 'awaiting' : 'active')"),
    'valid check-in must start with the waiting participants in the roster');
  assert.ok(panel.includes('const canCheckIn = organizerCheckInOpen(selected, clock)'));
  assert.ok(management.includes('attendanceSummary.active'));
  assert.ok(management.includes('attendanceSummary.checkedIn'));
  assert.ok(management.includes('accessibilityLabel="Toggle participant list"'));
  assert.ok(management.includes('accessibilityState={{ expanded: showRoster }}'));
  assert.ok(management.includes('{showRoster && attendanceLoaded && <>'));
  assert.ok(management.indexOf('attendanceSummary.checkedIn') < management.indexOf('{showRoster && attendanceLoaded && <>'));
  assert.ok(management.includes("canCheckIn ? 'Review arrivals' : 'View participants'"));
  assert.ok(management.includes('Manually confirm arrival'));
  assert.ok(management.includes('person.left_at === null && person.attendance_status === \'JOINED\' && canCheckIn'));
});

test('Event actions and stations are independent collapsed disclosures', () => {
  assert.ok(panel.includes('const [showStations, setShowStations] = useState(false)'));
  assert.ok(panel.includes('const [showEventActions, setShowEventActions] = useState(false)'));
  assert.ok(panel.includes('accessibilityLabel="Toggle event actions"'));
  assert.ok(panel.includes('accessibilityState={{ expanded: showEventActions }}'));
  assert.ok(panel.includes('{showEventActions && <View style={styles.managementActions}>'));
  assert.ok(panel.includes("changeState('COMPLETED')"));
  assert.ok(panel.includes("changeState('CANCELLED')"));
  assert.ok(panel.includes('accessibilityLabel="Toggle check-in station"'));
  assert.ok(panel.includes('accessibilityState={{ expanded: showStations }}'));
  assert.ok(panel.includes('{showStations && <>'));
  assert.ok(panel.includes("request('/stations/' + station.id + '/assignment'"));
  assert.ok(panel.includes("Alert.alert(status === 'CANCELLED' ? 'Cancel activity?'"));
});

test('Manage navigation/refresh preserve selections and do not leak previous roster', () => {
  assert.ok(panel.includes("if (selectedId !== activity.id) {"));
  assert.ok(panel.includes('setShowStations(false)'));
  assert.ok(panel.includes('setShowEventActions(false)'));
  assert.ok(panel.includes('setShowRoster(false); setShowStations(false); setShowEventActions(false)'));
  assert.ok(panel.includes('detailsRequestId.current !== requestId'));
  assert.ok(panel.includes('detailsRequestId.current += 1'));
  assert.ok(panel.includes('setAttendanceLoaded(attendanceOk)'));
  assert.ok(panel.includes('accessibilityLabel="Refresh attendance / stations"'));
  assert.ok(panel.includes('Attendance unavailable. Refresh attendance / stations to retry.'));
  assert.ok(panel.includes('accessibilityLabel="Back to events"'));
  assert.ok(panel.includes('onManagementOpen?.(); void showDetails(activity);'));
  assert.ok(launcher.includes("$expectedManageCompactMarker = 'Compact Manage v32.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP COMPACT MANAGE'));
});

test('No new permission, location, remote calls or unsafe unconfirmed action', () => {
  const helper = read('../organizerManage.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(panel.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(panel.includes('disabled={busy} onPress={() => changeState(\'CANCELLED\')}'));
});
