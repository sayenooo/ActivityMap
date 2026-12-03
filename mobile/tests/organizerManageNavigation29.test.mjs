import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const organizer = read('../OrganizerPanel.tsx');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('Manage is above both the activity editor and large organized events list', () => {
  const manage = organizer.indexOf('    {selected && <View style={styles.editor}>');
  const draft = organizer.indexOf('    {draft && <View style={styles.editor}>');
  const list = organizer.indexOf('    <Text style={styles.heading}>My organized events</Text>');
  assert.ok(manage > 0 && manage < draft && draft < list);
  assert.equal(organizer.split('{selected && <View style={styles.editor}>').length - 1, 1);
  assert.ok(organizer.includes('Organizer Navigation v29.0'));
});

test('Manage click scrolls the app to the beginning of Organize, not to roster bottom', () => {
  assert.ok(organizer.includes('onManagementOpen?: () => void'));
  assert.ok(organizer.includes('onManagementOpen?.(); void showDetails(activity);'));
  assert.ok(app.includes('onManagementOpen={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}'));
  assert.ok(app.includes('ref={mainScrollRef} style={styles.scroll}'));
  assert.ok(organizer.includes('onEditorStepChange?.()'));
});

test('Back to events is prominent at the top and cancels stale attendance fetches', () => {
  const blockStart = organizer.indexOf('    {selected && <View style={styles.editor}>');
  const blockEnd = organizer.indexOf('    {draft && <View style={styles.editor}>');
  const management = organizer.slice(blockStart, blockEnd);
  const header = management.indexOf('style={styles.managementHeader}');
  const attendance = management.indexOf('Attendance');
  assert.ok(header > 0 && header < attendance);
  assert.ok(management.includes('accessibilityLabel="Back to events"'));
  assert.ok(management.includes('onPress={closeManagement}'));
  assert.ok(management.includes('accessibilityRole="header"'));
  const close = organizer.slice(organizer.indexOf('function closeManagement()'),
    organizer.indexOf('  async function save()'));
  assert.ok(close.includes('detailsRequestId.current += 1'));
  assert.ok(close.includes('setSelectedId(null)'));
  assert.ok(close.includes('setAttendance([]); setStations([])'));
  assert.ok(close.includes('setAttendanceLoaded(false); setStationsLoaded(false)'));
  assert.ok(close.includes("setAttendanceView('active')"));
  assert.ok(!management.includes('title="Close management"'));
  assert.ok(!management.includes('title="Back to events"'));
});

test('Manage retains attendance, RFID, check-in, event actions and safe access', () => {
  assert.match(organizer, /accessibilityRole="header" style=\{\[styles\.heading, styles\.managementTitle\]\} numberOfLines=\{2\}>\s*\{selected\.title\}/);
  assert.ok(organizer.includes("changeState('COMPLETED')"));
  assert.ok(organizer.includes("changeState('CANCELLED')"));
  assert.ok(organizer.includes('attendanceSummary.checkedIn'));
  assert.ok(organizer.includes('visibleAttendance.map(person =>'));
  assert.ok(organizer.includes('Manually confirm arrival'));
  assert.ok(organizer.includes('canCheckIn &&'));
  assert.ok(organizer.includes('Check-in station'));
  assert.ok(organizer.includes('Refresh attendance / stations'));
  assert.ok(organizer.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(organizer.includes('detailsRequestId.current !== requestId'));
  assert.ok(launcher.includes("$expectedManageNavMarker = 'Organizer Navigation v29.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MANAGE NAVIGATION'));
});

test('Management navigation changes no backend endpoints or Expo permissions', () => {
  assert.ok(!organizer.includes('expo-location'));
  assert.ok(!organizer.includes('expo-calendar'));
  assert.ok(!organizer.includes('Linking.openURL'));
  assert.ok(organizer.includes("request('/activities/' + selected.id + '/state', token, 'PATCH'"));
  assert.ok(organizer.includes("request('/activities/' + activity.id + '/attendance/' + person.user_id, token, 'POST'"));
});
