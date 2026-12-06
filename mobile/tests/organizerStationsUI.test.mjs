import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../OrganizerStations.tsx', import.meta.url), 'utf8');

test('calls the station, mode and card routes', () => {
  assert.match(source, /\/admin\/stations/);
  assert.match(source, /\/mode`/);
  assert.match(source, /'PUT'/);
  assert.match(source, /\/admin\/cards/);
  assert.match(source, /'POST'/);
});

test('uses the pure helpers', () => {
  for (const name of ['normalizeCardUid', 'normalizeUsername', 'shouldPollStations', 'enrollErrorMessage',
    'enrollmentSecondsLeft', 'formatCountdown', 'stationEventLabel', 'unassignErrorMessage']) {
    assert.match(source, new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from './organizerStationsModel'`));
  }
});

test('polling interval is cleaned up and gated by shouldPollStations', () => {
  assert.match(source, /clearInterval/);
  assert.match(source, /shouldPollStations\(stations, isForeground\)/);
  assert.match(source, /3000/);
});

test('shows the expected labels', () => {
  for (const label of ['Start enrollment', 'Back to event mode', 'Link a card manually', 'Link card',
    'Event mode', 'No station assigned to you yet.', 'Already linked to an account', 'Waiting for a badge',
    'Card scanned at', 'Remove event?', '↻ Refresh', 'A new card was scanned', 'Use new card',
    'Check-ins on this station pause for up to 15 min.']) {
    assert.ok(source.includes(label), label);
  }
});

test('freezes the scanned card while typing and confirms before pausing an event station', () => {
  assert.match(source, /frozenUids/);
  assert.match(source, /Alert\.alert\(/);
  assert.match(source, /station\.mode !== 'ENROLLMENT' && station\.activity\)/);
  assert.doesNotMatch(source, /\bactivities\b/);
  assert.match(source, /setNow\(received\)/);
});

test('shows the single event of a station with a confirmed Remove button', () => {
  assert.match(source, /stationEventLabel\(station\.activity\)/);
  assert.match(source, /station\.activity \? \(/);
  assert.doesNotMatch(source, /station\.activities/);
  assert.match(source, /accessibilityLabel=\{`Remove \$\{station\.activity\.title\} from \$\{station\.label\}`\}/);
  assert.match(source, /askRemoveEvent\(station, station\.activity\)/);
  assert.match(source, /\/assignment\/\$\{encodeURIComponent\(event\.id\)\}`/);
  assert.match(source, /'DELETE'/);
});

test('username inputs are not auto-corrected and capped at 30', () => {
  assert.match(source, /autoCapitalize="none"/);
  assert.match(source, /autoCorrect=\{false\}/);
  assert.match(source, /maxLength=\{30\}/);
});

test('every Pressable declares a button role and a label', () => {
  const pressables = source.match(/<Pressable[\s\S]*?>/g) ?? [];
  assert.ok(pressables.length >= 4);
  for (const tag of pressables) {
    assert.match(tag, /accessibilityRole="button"/);
    assert.match(tag, /accessibilityLabel=/);
  }
});

test('manual link is disabled until both values are valid, and the username is sent without @', () => {
  assert.match(source, /manualReady/);
  assert.match(source, /disabled=\{!manualReady\}/);
  assert.match(source, /replace\(\/\^@\/, ''\)/);
});

const panel = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');

test('Manage: one event per station, move confirmation, empty list text', () => {
  assert.match(panel, /import \{[^}]*\bmoveStationPrompt\b[^}]*\bstationEventLabel\b[^}]*\} from '.\/organizerStationsModel'/);
  assert.match(panel, /activity: \{ id: string; title: string; check_in_mode: 'STANDARD' \| 'TEST'; mine: boolean \} \| null;/);
  assert.doesNotMatch(panel, /station\.activities|activities \?\? \[\]|station\.available|also: /);
  assert.ok(panel.includes('const linked = station.activity?.id === selected.id;'));
  assert.ok(panel.includes('stationEventLabel(station.activity)'));
  assert.ok(panel.includes('title="Use for this event"'));
  assert.ok(panel.includes('title="Remove from station"'));
  assert.ok(panel.includes('moveStationPrompt(station.label, station.activity, selected.id, selected.title)'));
  assert.ok(panel.includes("Alert.alert('Move station?', prompt, ["));
  assert.ok(panel.includes("{ text: 'Cancel', style: 'cancel' }"));
  assert.ok(panel.includes("{ text: 'Move', onPress: () => { void assignStation(station); } }"));
  assert.ok(panel.includes('onPress={() => askAssignStation(station)}'));
  assert.ok(panel.includes('You have no check-in station yet. Ask an admin to assign one to your account.'));
  assert.ok(!panel.includes('No enabled stations are configured.'));
});

test('never logs a card ID', () => {
  assert.doesNotMatch(source, /console\.\w+\(/);
});
