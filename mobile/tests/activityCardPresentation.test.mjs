import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityTimeBadge } from '../activityCardPresentation.ts';

const now = new Date(2026, 10, 17, 10, 0).getTime();
const iso = (d) => d.toISOString();
const at = (day, hour, minute = 0) => iso(new Date(2026, 10, day, hour, minute));
const event = (start_at, end_at) => ({ start_at, end_at });

test('card schedule is truthful for active, soon, today, tomorrow and later events', () => {
  assert.deepEqual(activityTimeBadge(event(at(17, 9), at(17, 12)), now),
    { label: 'Happening now', tone: 'live' });
  assert.deepEqual(activityTimeBadge(event(at(17, 10, 30), at(17, 12)), now),
    { label: 'Starting soon', tone: 'soon' });
  assert.deepEqual(activityTimeBadge(event(at(17, 11, 0), at(17, 12)), now),
    { label: 'Starting soon', tone: 'soon' });
  assert.deepEqual(activityTimeBadge(event(at(17, 12), at(17, 14)), now),
    { label: 'Today', tone: 'soon' });
  assert.deepEqual(activityTimeBadge(event(at(18, 10), at(18, 12)), now),
    { label: 'Tomorrow', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event(at(20, 10), at(20, 11)), now),
    { label: 'Upcoming', tone: 'neutral' });
});

test('end instant is exclusive and invalid schedules cannot claim an event is live', () => {
  assert.deepEqual(activityTimeBadge(event(at(17, 9), at(17, 10)), now),
    { label: 'Ended', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event(at(17, 12), at(17, 12)), now),
    { label: 'Time unavailable', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event(at(17, 13), at(17, 12)), now),
    { label: 'Time unavailable', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event('invalid', at(17, 12)), now),
    { label: 'Time unavailable', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event(at(17, 12), 'invalid'), now),
    { label: 'Time unavailable', tone: 'neutral' });
  assert.deepEqual(activityTimeBadge(event(at(17, 12), at(17, 13)), Number.NaN),
    { label: 'Time unavailable', tone: 'neutral' });
});

test('local calendar boundaries are used, not hard-coded KST or UTC calendar dates', () => {
  const late = new Date(2026, 10, 17, 23, 30).getTime();
  assert.equal(activityTimeBadge(event(at(18, 0, 10), at(18, 1)), late).label, 'Starting soon');
  assert.equal(activityTimeBadge(event(at(18, 8), at(18, 9)), late).label, 'Tomorrow');
  const midnight = new Date(2026, 10, 18, 0, 0).getTime();
  assert.equal(activityTimeBadge(event(at(18, 8), at(18, 9)), midnight).label, 'Today');
});

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const card = read('../ExploreActivityCard.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('cards show concise local schedule labels without inventing attendance or spots left', () => {
  assert.ok(app.includes('Cards v23.0'));
  assert.ok(card.includes('Activity Card v23.0'));
  assert.ok(card.includes("import { activityTimeBadge } from './activityCardPresentation'"));
  assert.ok(card.includes('activityTimeBadge(activity, now)'));
  assert.ok(card.includes('now = Date.now()'));
  assert.ok(app.includes("compact={exploreMode === 'map'} now={discoveryNow}"));
  assert.ok(card.includes('accessibilityLabel={`Activity schedule: ${schedule.label}`}'));
  assert.ok(card.includes('schedule.tone === \'live\' && styles.scheduleLive'));
  assert.ok(card.includes('schedule.tone === \'soon\' && styles.scheduleSoon'));
  assert.ok(card.includes('displayEventTime(activity.start_at)'));
  assert.ok(card.includes('activityCardFacts89(activity, now)'));
  assert.ok(card.includes('facts89.statusLabel'));
  assert.ok(card.includes('facts89.showAvailabilityNote'));
  assert.ok(card.includes('facts89.capacityLabel'));
  assert.ok(card.includes('facts89.durationLabel'));
  assert.ok(!card.includes('spots left'));
  const renderSource = card.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/\brating\b/i.test(renderSource), 'card must not invent ratings');
});

test('map, list, and existing details remain the only action targets', () => {
  assert.ok(card.includes('accessibilityLabel={`View activity: ${activity.title}`}'));
  assert.ok(card.includes('accessibilityLabel={`Show ${activity.title} on map`}'));
  assert.ok(card.includes('onPress={() => onOpen(activity)}'));
  assert.ok(card.includes('onPress={() => onShowOnMap(activity)}'));
  assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
  assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'),
    'pin first selects the visible event in the map preview');
  assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"),
    'Details remains accessible from the selected map preview');
  assert.ok(launcher.includes("$expectedCardsMarker = 'Cards v23.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP CARDS'));
});
