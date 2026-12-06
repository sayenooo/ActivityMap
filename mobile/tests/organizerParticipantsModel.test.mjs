import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  scanRowLabel,
  newScanAlerts,
  pendingCount,
  shouldPollScanQueue,
  scanActionErrorMessage,
} from '../organizerParticipantsModel.ts';

const alert = (activity_id, last_scanned_at, pending = 1) => ({
  activity_id, title: `Event ${activity_id}`, pending, last_scanned_at,
});

test('scanRowLabel names both kinds of row', () => {
  assert.equal(scanRowLabel({ kind: 'UNKNOWN_CARD' }), 'Card without account');
  assert.equal(scanRowLabel({ kind: 'NOT_REGISTERED' }), 'Not registered');
});

test('newScanAlerts returns new events and events with a later scan only', () => {
  const a1 = alert('a', '2026-12-07T10:00:00Z');
  assert.deepEqual(newScanAlerts([], []), []);
  assert.deepEqual(newScanAlerts([], [a1]), [a1], 'empty list then first scan');
  assert.deepEqual(newScanAlerts([a1], [a1]), [], 'nothing changed');
  const a2 = alert('a', '2026-12-07T10:01:00Z', 2);
  assert.deepEqual(newScanAlerts([a1], [a2]), [a2], '2nd scan of the same event');
  const older = alert('a', '2026-12-07T09:00:00Z');
  assert.deepEqual(newScanAlerts([a1], [older]), [], 'older scan is ignored');
  const b = alert('b', '2026-12-07T10:02:00Z');
  assert.deepEqual(newScanAlerts([a1], [a1, b]), [b], 'another event');
  assert.deepEqual(newScanAlerts([a1], []), [], 'alert gone');
});

test('pendingCount reads the event count or 0', () => {
  const alerts = [alert('a', '2026-12-07T10:00:00Z', 3)];
  assert.equal(pendingCount(alerts, 'a'), 3);
  assert.equal(pendingCount(alerts, 'b'), 0);
  assert.equal(pendingCount([], 'a'), 0);
});

test('shouldPollScanQueue needs foreground, ACTIVE, attendance on and not TEST', () => {
  const ok = { status: 'ACTIVE', attendance_enabled: true, check_in_mode: 'STANDARD' };
  assert.equal(shouldPollScanQueue(true, ok), true);
  assert.equal(shouldPollScanQueue(true, { status: 'ACTIVE', attendance_enabled: true }), true, 'mode absent');
  assert.equal(shouldPollScanQueue(false, ok), false, 'background');
  assert.equal(shouldPollScanQueue(true, { ...ok, status: 'COMPLETED' }), false);
  assert.equal(shouldPollScanQueue(true, { ...ok, attendance_enabled: false }), false);
  assert.equal(shouldPollScanQueue(true, { ...ok, check_in_mode: 'TEST' }), false);
});

test('scanActionErrorMessage maps HTTP statuses to user-facing text', () => {
  assert.equal(scanActionErrorMessage(403), 'Only the organizer can do this.');
  assert.equal(scanActionErrorMessage(404), 'Scan expired or username not found.');
  assert.equal(scanActionErrorMessage(409), 'This card or this account is already linked, or the event is full.');
  assert.equal(scanActionErrorMessage(422), 'Check the username.');
  assert.equal(scanActionErrorMessage(500), 'Could not update. Try again.');
  assert.equal(scanActionErrorMessage(0), 'Could not update. Try again.');
  // The server detail wins over the status.
  assert.equal(scanActionErrorMessage(422, 'event not eligible'), 'This event is no longer open for check-in.');
  assert.equal(scanActionErrorMessage(409, 'Event not eligible'), 'This event is no longer open for check-in.');
  assert.equal(scanActionErrorMessage(404, 'station unavailable'), 'This station is not yours: ask an admin to link this card.');
  assert.equal(scanActionErrorMessage(404, 'scan not found'), 'Scan expired or username not found.');
  assert.equal(scanActionErrorMessage(500, ''), 'Could not update. Try again.');
});
