import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const queue = readFileSync(new URL('../OrganizerScanQueue.tsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');

test('shows the expected labels', () => {
  for (const label of ['Add to event', 'Link and register', 'Link only', 'Participant without account']) {
    assert.ok(queue.includes(label), label);
  }
  assert.ok(panel.includes("['participants', 'Participants']"));
  assert.ok(panel.includes("['event', 'Event']"));
  assert.ok(panel.includes('`${label} (${pending})`'));
});

test('calls the scan-queue, participant, card-link and scan-alerts routes', () => {
  assert.ok(queue.includes('/scan-queue`'));
  assert.ok(queue.includes('/scan-queue/${encodeURIComponent(row.id)}/${path}`'));
  assert.ok(queue.includes("act(row, 'participant')"));
  assert.ok(queue.includes("'card-link'"));
  assert.ok(queue.includes("'POST'"));
  assert.ok(queue.includes('register: true'));
  assert.ok(queue.includes('register: false'));
  assert.ok(panel.includes("'/me/scan-alerts'"));
});

test('uses the pure helpers', () => {
  assert.match(queue, /import \{[^}]*\bscanActionErrorMessage\b[^}]*\bscanRowLabel\b[^}]*\bshouldPollScanQueue\b[^}]*\} from '.\/organizerParticipantsModel'/);
  assert.match(queue, /import \{ normalizeUsername \} from '.\/organizerStationsModel'/);
  assert.match(panel, /import \{ newScanAlerts, pendingCount \} from '.\/organizerParticipantsModel'/);
});

test('queue polls every 5 s only when allowed, and cleans its timer', () => {
  assert.ok(queue.includes('const POLL_MS = 5000;'));
  assert.ok(queue.includes('shouldPollScanQueue(isForeground, activity)'));
  assert.ok(queue.includes('setInterval(() => { void load(); }, POLL_MS)'));
  assert.match(queue, /clearInterval\(timer\)/);
  // A late answer from a previous load or event is ignored.
  assert.ok(queue.includes('sequence !== loadSequence.current'));
});

test('alerts poll every 15 s in the foreground, keep quiet on failure, and clean the timer', () => {
  assert.ok(panel.includes('setInterval(poll, 15000)'));
  assert.ok(panel.includes('if (!isForeground) return undefined;'));
  assert.ok(panel.includes('clearInterval(timer)'));
  const alerts = panel.slice(panel.indexOf("'/me/scan-alerts'"),
    panel.indexOf('function openEditor('));
  assert.ok(alerts.includes('.catch(() => { /* keep the last alerts */ })'));
  assert.ok(!alerts.includes('Alert.alert'));
  assert.ok(!alerts.includes('setError'));
});

test('banner text, Review opens the event on the Participants tab', () => {
  assert.ok(panel.includes('`New scan at ${alert.title}: ${alert.pending} to review`'));
  assert.ok(panel.includes('>Review</Text>'));
  const review = panel.slice(panel.indexOf('function reviewScans('), panel.indexOf('async function save()'));
  assert.ok(review.includes('void showDetails(activity);'));
  assert.ok(review.indexOf('void showDetails(activity);') < review.indexOf("setManagementTab('participants')"));
  assert.ok(panel.includes('pendingCount(scanAlerts, selected.id)'));
  assert.ok(panel.includes('newScanAlerts(previousScanAlerts.current, rows)'));
});

test('Manage tab resets to Event on open and close; Participants shows the queue then the roster', () => {
  assert.ok(panel.includes("useState<'event' | 'participants'>('event')"));
  const close = panel.slice(panel.indexOf('function closeManagement()'), panel.indexOf('// Lighter than showDetails'));
  assert.ok(close.includes("setManagementTab('event')"));
  const show = panel.slice(panel.indexOf('async function showDetails('), panel.indexOf('// Organizer Navigation v29.0:'));
  assert.ok(show.includes("setManagementTab('event')"));
  const participants = panel.indexOf("{managementTab === 'participants' && <>");
  assert.ok(participants > 0);
  assert.ok(participants < panel.indexOf('<OrganizerScanQueue'));
  assert.ok(panel.indexOf('<OrganizerScanQueue') < panel.indexOf('{showRoster && attendanceLoaded && <>'));
  assert.ok(panel.includes("{managementTab === 'event' && selected.attendance_enabled && <View style={styles.managementStations}>"));
});

test('queue actions refresh attendance and the alerts, errors use scanActionErrorMessage', () => {
  assert.ok(queue.includes('onChanged();'));
  assert.ok(queue.includes('scanActionErrorMessage(httpStatusOf(error), error instanceof Error ? error.message'));
  assert.ok(panel.includes('onChanged={scanQueueChanged}'));
  assert.ok(panel.includes('refreshScanAlertsRef.current();'));
});

test('a failed link keeps the form open so the organizer can retry with "Link only"', () => {
  const act = queue.slice(queue.indexOf('async function act('), queue.indexOf('function toggleRow('));
  const success = act.slice(act.indexOf('try {'), act.indexOf('} catch'));
  const failure = act.slice(act.indexOf('} catch'));
  assert.ok(success.includes('setOpenId(null)'));
  assert.ok(!failure.includes('setOpenId(null)'));
  assert.ok(failure.includes('setNote(row.id, scanActionErrorMessage'));
});

test('the username is normalised before it is sent, buttons wait for a valid one', () => {
  assert.ok(queue.includes("normalizeUsername(username.replace(/^@/, ''))"));
  assert.ok(queue.includes('disabled={!typedUsername || !!busyId}'));
  assert.match(queue, /autoCapitalize="none"/);
  assert.match(queue, /autoCorrect=\{false\}/);
  assert.match(queue, /maxLength=\{30\}/);
});

test('every Pressable declares a button or tab role and a label', () => {
  for (const source of [queue]) {
    const pressables = source.match(/<Pressable[\s\S]*?>/g) ?? [];
    assert.ok(pressables.length >= 3);
    for (const tag of pressables) {
      assert.match(tag, /accessibilityRole="button"/);
      assert.match(tag, /accessibilityLabel=/);
    }
  }
});

test('never logs a card ID and never imports expo-notifications', () => {
  assert.doesNotMatch(queue, /console\.\w+\(/);
  assert.doesNotMatch(panel, /console\.\w+\([^)]*card_uid/);
  assert.doesNotMatch(queue, /expo-notifications/);
  assert.doesNotMatch(panel, /expo-notifications/);
});
