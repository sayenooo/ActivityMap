import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCardUid,
  normalizeUsername,
  enrollmentSecondsLeft,
  formatCountdown,
  shouldPollStations,
  enrollErrorMessage,
  stationEventLabel,
  moveStationPrompt,
  unassignErrorMessage,
} from '../organizerStationsModel.ts';

const serverNow = '2026-12-03T12:00:00Z';
const serverNowMs = Date.parse(serverNow);
const station = (changes = {}) => ({
  id: '22222222-2222-4222-8222-222222222222',
  label: 'Door A',
  mode: 'ENROLLMENT',
  enrollment_until: '2026-12-03T12:05:00Z',
  activity_id: null,
  activity_title: null,
  activity: null,
  last_scan: null,
  ...changes,
});

test('normalizeCardUid strips separators, uppercases and accepts 8, 14 or 20 hex characters', () => {
  assert.equal(normalizeCardUid('04:a1:b2:c3'), '04A1B2C3');
  assert.equal(normalizeCardUid('04 A1 B2 C3 D4 E5 F6'), '04A1B2C3D4E5F6');
  assert.equal(normalizeCardUid('04-a1-b2-c3-d4-e5-f6-07-08-09'), '04A1B2C3D4E5F6070809', '20 hex');
  assert.equal(normalizeCardUid('0123456789'), null, '10 characters');
  assert.equal(normalizeCardUid('ZZ112233'), null, 'non hex');
  assert.equal(normalizeCardUid(''), null);
});

test('normalizeUsername trims, lowercases and applies the server regex', () => {
  assert.equal(normalizeUsername(' Bob_9 '), 'bob_9');
  assert.equal(normalizeUsername('9bob'), null, 'must start with a letter');
  assert.equal(normalizeUsername('ab'), null, 'too short');
  assert.equal(normalizeUsername('a'.repeat(31)), null, 'too long');
  assert.equal(normalizeUsername('bob-9'), null, 'hyphen not allowed');
});

test('enrollmentSecondsLeft follows the server clock, not the phone clock', () => {
  // Phone clock 60 s ahead of the server at fetch time: the server said 5 min left.
  const fetchedAt = serverNowMs + 60_000;
  assert.equal(enrollmentSecondsLeft(station(), serverNow, fetchedAt, fetchedAt), 300);
  // 10 s later on the phone, 10 s later on the server.
  assert.equal(enrollmentSecondsLeft(station(), serverNow, fetchedAt, fetchedAt + 10_000), 290);
});

test('enrollmentSecondsLeft is 0 in event mode, after expiry or on invalid data', () => {
  assert.equal(enrollmentSecondsLeft(station({ mode: 'EVENT', enrollment_until: null }),
    serverNow, serverNowMs, serverNowMs), 0);
  assert.equal(enrollmentSecondsLeft(station({ enrollment_until: null }),
    serverNow, serverNowMs, serverNowMs), 0);
  assert.equal(enrollmentSecondsLeft(station(), serverNow, serverNowMs, serverNowMs + 300_000), 0,
    'exactly expired');
  assert.equal(enrollmentSecondsLeft(station(), serverNow, serverNowMs, serverNowMs + 900_000), 0,
    'long expired');
  assert.equal(enrollmentSecondsLeft(station({ enrollment_until: 'bad' }),
    serverNow, serverNowMs, serverNowMs), 0);
});

test('formatCountdown renders mm:ss and clamps invalid values', () => {
  assert.equal(formatCountdown(845), '14:05');
  assert.equal(formatCountdown(300), '05:00');
  assert.equal(formatCountdown(9), '00:09');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(-5), '00:00');
  assert.equal(formatCountdown(Number.NaN), '00:00');
});

test('shouldPollStations polls only when a station is in enrollment and the app is in foreground', () => {
  const enrolling = [station({ mode: 'EVENT', enrollment_until: null }), station()];
  const eventOnly = [station({ mode: 'EVENT', enrollment_until: null })];
  assert.equal(shouldPollStations(enrolling, true), true);
  assert.equal(shouldPollStations(enrolling, false), false, 'background app does not poll');
  assert.equal(shouldPollStations(eventOnly, true), false);
  assert.equal(shouldPollStations([], true), false);
});

const entry = (title, id = title) => ({ id, title, check_in_mode: 'STANDARD' });

test('stationEventLabel shows the event title or that none is assigned', () => {
  assert.equal(stationEventLabel(null), 'No event assigned');
  assert.equal(stationEventLabel(entry('Hike')), 'Event: Hike');
});

test('moveStationPrompt asks only when the station carries another event', () => {
  assert.equal(moveStationPrompt('Door A', null, 'e2', 'Lab'), null, 'free station');
  assert.equal(moveStationPrompt('Door A', entry('Hike', 'e2'), 'e2', 'Hike'), null, 'same event');
  assert.equal(
    moveStationPrompt('Door A', entry('Hike', 'e1'), 'e2', 'Lab'),
    'Door A is used by "Hike". Move it to "Lab"?',
  );
});

test('unassignErrorMessage maps HTTP statuses to user-facing text', () => {
  assert.equal(unassignErrorMessage(403), 'Only the event organizer or the station manager can remove it.');
  assert.equal(unassignErrorMessage(404), 'This event is no longer on the station.');
  assert.equal(unassignErrorMessage(500), 'Could not remove the event. Try again.');
  assert.equal(unassignErrorMessage(0), 'Could not remove the event. Try again.');
});

test('enrollErrorMessage maps HTTP statuses to user-facing text', () => {
  assert.equal(enrollErrorMessage(403), 'Administrator access required.');
  assert.equal(enrollErrorMessage(404), 'No account with this username.');
  assert.equal(enrollErrorMessage(409), 'This card is already linked to an account.');
  assert.equal(enrollErrorMessage(422), 'Invalid card ID (8, 14 or 20 hex characters).');
  assert.equal(enrollErrorMessage(500), 'Could not link the card. Try again.');
});
