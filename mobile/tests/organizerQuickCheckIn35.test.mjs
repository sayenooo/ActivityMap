import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canConfirmArrival, checkInProgress } from '../organizerQuickCheckIn35.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../OrganizerPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

const person = (changes = {}) => ({
  user_id: '11111111-1111-4111-8111-111111111111',
  left_at: null,
  attendance_status: 'JOINED',
  ...changes,
});
const activity = (changes = {}) => ({
  status: 'ACTIVE',
  attendance_enabled: true,
  start_at: '2026-11-20T10:00:00Z',
  end_at: '2026-11-20T11:00:00Z',
  check_in_opens_at: '2026-11-20T09:45:00Z',
  check_in_closes_at: '2026-11-20T10:30:00Z',
  ...changes,
});
const at = hhmm => Date.parse(`2026-11-20T${hhmm}:00Z`);

test('quick confirmation only enables for valid waiting registrants during a real arrival window', () => {
  assert.equal(canConfirmArrival(activity(), person(), at('09:44')), false);
  assert.equal(canConfirmArrival(activity(), person(), at('09:45')), true);
  assert.equal(canConfirmArrival(activity(), person(), at('10:00')), true);
  assert.equal(canConfirmArrival(activity(), person(), at('10:29')), true);
  assert.equal(canConfirmArrival(activity(), person(), at('10:30')), false);
  assert.equal(canConfirmArrival(activity(), person(), Number.NaN), false);
});

test('quick confirmation cannot check in departed, already checked-in, or invalid IDs', () => {
  assert.equal(canConfirmArrival(activity(), null, at('10:00')), false);
  assert.equal(canConfirmArrival(null, person(), at('10:00')), false);
  for (const changes of [
    {left_at:'2026-11-20T09:59:00Z'},
    {attendance_status:'CHECKED_IN'},
    {user_id:''},
    {user_id:'invalid'},
  ]) assert.equal(canConfirmArrival(activity(), person(changes), at('10:00')), false);
  for (const changes of [
    {status:'CANCELLED'}, {status:'COMPLETED'}, {attendance_enabled:false},
    {check_in_opens_at:null}, {check_in_closes_at:'bad'},
    {end_at:'2026-11-20T09:55:00Z'},
  ]) assert.equal(canConfirmArrival(activity(changes), person(), at('10:00')), false);
});

test('honest progress excludes departed registrants and never reaches 100 with arrivals pending', () => {
  assert.deepEqual(checkInProgress({checkedIn:2,awaiting:3}),
    {checkedIn:2,awaiting:3,total:5,percent:40});
  assert.deepEqual(checkInProgress({checkedIn:3,awaiting:0}),
    {checkedIn:3,awaiting:0,total:3,percent:100});
  assert.deepEqual(checkInProgress({checkedIn:0,awaiting:0}),
    {checkedIn:0,awaiting:0,total:0,percent:0});
  assert.deepEqual(checkInProgress({checkedIn:-3,awaiting:Number.NaN}),
    {checkedIn:0,awaiting:0,total:0,percent:0});
  assert.equal(checkInProgress({checkedIn:999,awaiting:1}).percent,99);
});

test('Quick Check-in v35.0 shows progress and a direct waiting-list shortcut', () => {
  assert.ok(panel.includes('Organizer Quick Check-in v35.0'));
  assert.ok(panel.includes('const arrivalProgress = checkInProgress(attendanceSummary)'));
  assert.ok(panel.includes('{canCheckIn && <View style={styles.quickCheckInSummary}>'));
  assert.ok(panel.includes('arrivalProgress.checkedIn'));
  assert.ok(panel.includes('arrivalProgress.awaiting'));
  assert.ok(panel.includes('arrivalProgress.percent'));
  assert.ok(panel.includes('accessibilityLabel="Review waiting arrivals"'));
  assert.ok(panel.includes("setShowRoster(true); setAttendanceView('awaiting'); setRosterLimit(12); setRosterQuery('')"));
  assert.ok(panel.includes('accessibilityLabel={`Manually confirm arrival for'));
  assert.ok(panel.includes('<Text style={styles.quickConfirmText}>✓ Confirm present</Text>'));
  assert.ok(panel.includes('style={[styles.item, canConfirmArrival(selected, person, clock) && styles.quickPendingCard]}'));
  assert.ok(panel.includes('disabled={busy || loadingDetails}'));
});

test('manual check-in is deliberate, revalidates upon confirmation and rejects duplicate prompts', () => {
  const start = panel.indexOf('  function confirmArrival(person: Attendee)');
  const end = panel.indexOf('  async function assignStation(', start);
  const confirm = panel.slice(start,end);
  assert.ok(start > 0 && end > start);
  assert.ok(confirm.includes('canConfirmArrival(activity, person, Date.now())'));
  assert.ok(confirm.includes('actionInFlight.current || pendingArrivalRef.current'));
  assert.ok(confirm.includes('const requestId = detailsRequestId.current'));
  assert.ok(confirm.includes('pendingArrivalRef.current = confirmation'));
  assert.ok(confirm.includes('Alert.alert(\'Confirm arrival?\''));
  assert.ok(confirm.includes("text: 'Not yet', style: 'cancel', onPress: clearPrompt"));
  assert.ok(confirm.includes("text: 'Confirm arrival', onPress: () =>"));
  assert.ok(confirm.includes('pendingArrivalRef.current !== confirmation'));
  assert.ok(confirm.includes('detailsRequestId.current !== requestId'));
  assert.ok(confirm.includes('!canConfirmArrival(stateContext310.current.selected, latestPerson, Date.now())'));
  assert.ok(confirm.includes("request('/activities/' + activity.id + '/attendance/' + person.user_id, token, 'POST')"));
  assert.ok(confirm.includes('await showDetails(stateContext310.current.selected!)'));
  assert.ok(confirm.includes('canConfirmArrival(stateContext310.current.selected, latestPerson, Date.now())'));
  assert.ok(confirm.includes('if (!currentManagement314(ticket)) return;'));
  assert.ok(confirm.includes('.finally(clearPrompt)'));
  assert.ok(!confirm.includes("request('/activities/' + selected.id"));
});

test('switching events/closing Manage invalidates stale confirmation and clears success', () => {
  const show = panel.slice(panel.indexOf('  async function showDetails('),panel.indexOf('  // Organizer Navigation v29.0:'));
  const close = panel.slice(panel.indexOf('  function closeManagement()'), panel.indexOf('  async function save()'));
  assert.ok(show.includes("if (selectedId !== activity.id) {"));
  assert.ok(show.includes('pendingArrivalRef.current = null'));
  assert.ok(show.includes("setCheckInNotice('')"));
  assert.ok(close.includes('detailsRequestId.current += 1'));
  assert.ok(close.includes('pendingArrivalRef.current = null'));
  assert.ok(close.includes("setCheckInNotice('')"));
  assert.ok(panel.includes("setCheckInNotice(`Arrival recorded for ${label}.`)"));
  assert.ok(panel.includes('accessibilityLiveRegion="polite"'));
  assert.ok(launcher.includes("$expectedQuickCheckInMarker = 'Organizer Quick Check-in v35.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP QUICK CHECK-IN'));
});

test('no new APIs, permissions, background GPS, fake attendance or bulk confirmation', () => {
  const helper = read('../organizerQuickCheckIn35.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!panel.includes('bulkCheckIn'));
  assert.ok(panel.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(panel.includes('summarizeOrganizerAttendance(attendance)'));
  assert.ok(panel.includes('person.left_at === null && person.attendance_status === \'JOINED\' && canCheckIn'));
  assert.ok(panel.includes('Alert.alert(\'Confirm arrival?\''));
  assert.ok(panel.includes("request('/activities/' + activity.id + '/attendance/' + person.user_id, token, 'POST')"));
});
