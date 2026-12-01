import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendarDraftUrlForActivity } from '../activityCalendar.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const event = (overrides = {}) => ({
  title: 'Lacrosse & Friends', location_name: 'Sejong University, Seoul',
  start_at: '2026-11-18T09:00:00.000Z',
  end_at: '2026-11-18T11:00:00.000Z',
  status: 'ACTIVE', ...overrides,
});

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const details = read('../ActivityDetailsPanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('prefilled Google Calendar draft uses correct UTC instants and encoded details', () => {
  const url = calendarDraftUrlForActivity(event(), now);
  assert.ok(url?.startsWith('https://calendar.google.com/calendar/render?action=TEMPLATE&'));
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('action'), 'TEMPLATE');
  assert.equal(parsed.searchParams.get('text'), 'Lacrosse & Friends');
  assert.equal(parsed.searchParams.get('dates'), '20261118T090000Z/20261118T110000Z');
  assert.equal(parsed.searchParams.get('location'), 'Sejong University, Seoul');
  assert.equal(parsed.searchParams.has('details'), false);
  assert.equal(parsed.searchParams.has('origin'), false);
});

test('different timezone offsets yield the same UTC event instant', () => {
  const utc = calendarDraftUrlForActivity(event(), now);
  const withOffset = calendarDraftUrlForActivity(event({
    start_at: '2026-11-18T18:00:00+09:00',
    end_at: '2026-11-18T20:00:00+09:00',
  }), now);
  assert.equal(withOffset, utc);
});

test('cancelled, completed, ended, malformed or reversed times never launch calendar', () => {
  assert.equal(calendarDraftUrlForActivity(null, now), null);
  assert.equal(calendarDraftUrlForActivity(undefined, now), null);
  assert.equal(calendarDraftUrlForActivity(event({status: 'CANCELLED'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({status: 'COMPLETED'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({end_at: '2026-11-17T12:00:00Z'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({end_at: 'invalid'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({start_at: 'invalid'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({start_at: '2026-11-19T11:00:00Z'}), now), null);
  assert.equal(calendarDraftUrlForActivity(event(), NaN), null);
  assert.equal(calendarDraftUrlForActivity(event({title: '   '}), now), null);
  assert.equal(calendarDraftUrlForActivity(event({title: null}), now), null);
});

test('untrusted text is bounded, encoded, and cannot inject query parameters', () => {
  const url = calendarDraftUrlForActivity(event({
    title: '\u0001My event&action=DELETE#X'.repeat(30),
    location_name: '\rPlace?dates=bad&token=secret'.repeat(50),
  }), now);
  assert.ok(url !== null);
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('action'), 'TEMPLATE');
  assert.ok(parsed.searchParams.get('text').length <= 120);
  assert.ok(parsed.searchParams.get('location').length <= 200);
  assert.equal(parsed.searchParams.has('token'), false);
  assert.equal(parsed.searchParams.has('details'), false);
  assert.equal(parsed.searchParams.has('origin'), false);
  assert.ok(!parsed.searchParams.get('text').includes('\u0001'));
});

test('optional empty location never fabricates a venue', () => {
  const url = calendarDraftUrlForActivity(event({location_name:' \n ' }), now);
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.has('location'), false);
});

test('the card offers a deliberate, non-saving external action and handles failures', () => {
  assert.ok(details.includes("import { calendarDraftUrlForActivity } from './activityCalendar'"));
  assert.ok(details.includes("Calendar v27.0"));
  assert.ok(details.includes('const calendarUrl = calendarDraftUrlForActivity(activity)'));
  assert.ok(details.includes('calendarDraftUrlForActivity(activity, Date.now())'));
  assert.ok(details.includes('accessibilityLabel="Add activity to Google Calendar"'));
  assert.ok(details.includes('{calendarUrl && <Pressable'));
  assert.ok(details.includes('onPress={() => void openCalendarDraft()}'));
  assert.ok(details.includes('await Linking.openURL(url)'));
  assert.ok(details.includes("Alert.alert('Could not open calendar'"));
  assert.ok(details.includes('review and save there'));
  assert.ok(details.includes('onPress={joinOrConfirmLeave}'));
  assert.ok(details.includes("Alert.alert('Leave this activity?'"));
  assert.ok(details.includes("text: 'Stay joined', style: 'cancel'"));
  assert.ok(details.includes("onPress: () => onLeaveConfirmed(activity.id)"));
  assert.ok(details.includes('onPress={openCurrentChat307}'));
  assert.ok(details.includes('if(!token||!userId||busy||!chatAvailable||!chatWindowOpen119(activity,Date.now()))return;'));
  assert.ok(details.includes('onOpenChat();'));
  assert.ok(details.includes('onPress={onToggleFavorite}'));
  assert.ok(launcher.includes("$expectedCalendarMarker = 'Calendar v27.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP CALENDAR'));
});

test('calendar integration requires no device calendar permission or new API', () => {
  const helper = read('../activityCalendar.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-calendar'));
  assert.ok(!details.includes('expo-calendar'));
  assert.ok(!helper.includes('access_token'));
  assert.ok(!helper.includes('refresh_token'));
});
