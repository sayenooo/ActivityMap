import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterExploreTime, sortExploreActivities } from '../exploreFilters.ts';

const event = (id, start_at, end_at, overrides = {}) => ({
  id, start_at, end_at, ...overrides,
});
const now = Date.parse('2026-11-17T12:00:00Z');

test('Any time preserves the server-visible input without mutation', () => {
  const events = [event('a', '2026-11-17T13:00:00Z', '2026-11-17T14:00:00Z')];
  assert.equal(filterExploreTime(events, 'all', now), events);
});

test('Today uses the device local calendar and includes an already-running event', () => {
  const local = new Date(2026, 10, 17, 12, 0).getTime();
  const todayStart = new Date(2026, 10, 17, 13, 0).toISOString();
  const todayEnd = new Date(2026, 10, 17, 15, 0).toISOString();
  const yesterday = new Date(2026, 10, 16, 23, 0).toISOString();
  const tomorrow = new Date(2026, 10, 18, 10, 0).toISOString();
  const events = [
    event('today', todayStart, todayEnd),
    event('ongoing', yesterday, todayEnd),
    event('tomorrow', tomorrow, new Date(2026, 10, 18, 11).toISOString()),
    event('ended', yesterday, new Date(2026, 10, 17, 9).toISOString()),
  ];
  assert.deepEqual(filterExploreTime(events, 'today', local).map(e => e.id), ['today', 'ongoing']);
});

test('Next 7 days includes only events that start before the horizon and have not ended', () => {
  const day = 24 * 60 * 60 * 1000;
  const events = [
    event('soon', new Date(now + day).toISOString(), new Date(now + 2 * day).toISOString()),
    event('boundary', new Date(now + 7 * day).toISOString(), new Date(now + 8 * day).toISOString()),
    event('past', new Date(now - 2 * day).toISOString(), new Date(now - day).toISOString()),
    event('invalid', 'invalid', new Date(now + day).toISOString()),
  ];
  assert.deepEqual(filterExploreTime(events, 'week', now).map(e => e.id), ['soon']);
});

test('Soonest-first sort is deterministic, pure and places invalid dates last', () => {
  const events = [
    event('late', '2026-11-18T10:00:00Z', '2026-11-18T12:00:00Z'),
    event('b', '2026-11-17T15:00:00Z', '2026-11-17T16:00:00Z'),
    event('a', '2026-11-17T15:00:00Z', '2026-11-17T16:00:00Z'),
    event('bad', 'not-a-date', '2026-11-20T16:00:00Z'),
  ];
  const sorted = sortExploreActivities(events);
  assert.deepEqual(sorted.map(e => e.id), ['a', 'b', 'late', 'bad']);
  assert.deepEqual(events.map(e => e.id), ['late', 'b', 'a', 'bad']);
});

test('Malformed start/end never pass a finite date filter', () => {
  const events = [event('bad', 'x', 'x'), event('good', '2026-11-17T13:00:00Z', '2026-11-17T15:00:00Z')];
  assert.deepEqual(filterExploreTime(events, 'week', now).map(e => e.id), ['good']);
});
