import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterDiscoverableActivities } from '../discovery.ts';

const now = Date.parse('2026-11-16T10:00:00Z');
function activity(changes = {}) {
  return {
    id: 'event', title: 'Lacrosse practice', description: 'Campus sports', category: 'Sports',
    location_name: 'Sejong University', end_at: '2026-11-16T11:00:00Z', status: 'ACTIVE',
    ...changes,
  };
}

test('shows only future active events', () => {
  const activities = [activity(), activity({id:'past', end_at:'2026-11-16T09:00:00Z'}),
    activity({id:'canceled', status:'CANCELLED'}), activity({id:'completed', status:'COMPLETED'})];
  assert.deepEqual(filterDiscoverableActivities(activities, '', '', now).map(a=>a.id), ['event']);
});

test('event disappears exactly at its scheduled end, without a network refresh', () => {
  const events = [activity()];
  assert.equal(filterDiscoverableActivities(events, '', '', now).length, 1);
  assert.equal(filterDiscoverableActivities(events, '', '', Date.parse('2026-11-16T11:00:00Z')).length, 0);
});

test('category and text search ignore case and whitespace', () => {
  const events = [activity(), activity({id:'walk', category:'Hiking',title:'Evening walk'})];
  assert.deepEqual(filterDiscoverableActivities(events, ' sports ', 'sejong', now).map(a=>a.id), ['event']);
  assert.deepEqual(filterDiscoverableActivities(events, 'hiking', ' EVENING ', now).map(a=>a.id), ['walk']);
});

test('malformed timestamps never become visible', () => {
  assert.deepEqual(filterDiscoverableActivities([activity({end_at:'broken'})], '', '', now), []);
});
