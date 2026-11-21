import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterDiscoverableActivities, exploreSearchTerms, normalizeExploreText } from '../discovery.ts';
import { rankExploreSearch, sortExploreActivities } from '../exploreFilters.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const activity = (id, changes = {}) => ({
  id, title: 'Lacrosse practice', description: 'Fresh air and exercise',
  category: 'Sports', location_name: 'Sejong University',
  start_at: '2026-11-18T10:00:00Z', end_at: '2026-11-18T11:00:00Z',
  status: 'ACTIVE', ...changes,
});

test('multiword search finds public events regardless of query order and field', () => {
  const events = [
    activity('lacrosse'),
    activity('hiking', { title: 'Evening hike', category: 'Outdoors' }),
    activity('cancelled', { status:'CANCELLED', title:'Sejong Lacrosse' }),
    activity('ended', { end_at:'2026-11-17T11:59:00Z' }),
  ];
  assert.deepEqual(filterDiscoverableActivities(events, '', ' SEJONG   lacrosse ', now).map(a => a.id), ['lacrosse']);
  assert.deepEqual(filterDiscoverableActivities(events, 'SPORTS', 'lacrosse sejong', now).map(a => a.id), ['lacrosse']);
  assert.deepEqual(filterDiscoverableActivities(events, '', 'sports fresh', now).map(a => a.id), ['lacrosse']);
  assert.deepEqual(filterDiscoverableActivities(events, '', 'lacrosse missing', now), []);
  assert.deepEqual(filterDiscoverableActivities(events, 'Outdoors', 'lacrosse', now), []);
});

test('search folds accents, quote marks and punctuation from invitations', () => {
  const events = [activity('cafe', {
    title: 'Café meetup / Book club', location_name: 'Sejong-University',
  })];
  assert.equal(normalizeExploreText('  CAFÉ  '), 'cafe');
  assert.deepEqual(exploreSearchTerms('  "Café meetup"  '), ['cafe', 'meetup']);
  assert.deepEqual(filterDiscoverableActivities(events, '', '"cafe meetup"', now).map(a => a.id), ['cafe']);
  assert.deepEqual(filterDiscoverableActivities(events, '', 'book club sejong', now).map(a => a.id), ['cafe']);
  assert.deepEqual(filterDiscoverableActivities(events, '', 'x'.repeat(121), now), []);
});

test('best match ranks exact title, prefix and mention before location; never mutates', () => {
  const events = [
    activity('place', { title:'Student walk', location_name:'Lacrosse court' }),
    activity('mention', { title:'Intro to lacrosse' }),
    activity('prefix', { title:'Lacrosse practice' }),
    activity('exact', { title:'Lacrosse' }),
  ];
  const before = events.map(a => a.id);
  const ranked = rankExploreSearch(events, 'LACROSSE');
  assert.deepEqual(ranked.map(a => a.id), ['exact','prefix','mention','place']);
  assert.deepEqual(events.map(a => a.id), before);
  assert.equal(rankExploreSearch(events, ''), events);
});

test('equal relevance preserves the existing soonest-first and stable id ordering', () => {
  const events = sortExploreActivities([
    activity('b', { title:'Outdoor lacrosse', start_at:'2026-11-18T11:00:00Z' }),
    activity('a', { title:'Outdoor lacrosse', start_at:'2026-11-18T10:00:00Z' }),
    activity('c', { title:'Outdoor lacrosse', start_at:'2026-11-18T10:00:00Z' }),
  ]);
  assert.deepEqual(rankExploreSearch(events,'lacrosse').map(a=>a.id), ['a','c','b']);
});

const app = readFileSync(new URL('../App.tsx', import.meta.url),'utf8');
const launcher = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1', import.meta.url),'utf8');

test('Quick Matches only open authorized Explore results and do not fetch separately', () => {
  assert.ok(app.includes('Search v20.0'));
  assert.ok(app.includes('const quickMatches = search.trim().length >= 2 ? exploreResults.slice(0, 3) : [];'));
  assert.ok(app.includes('rankExploreSearch('));
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
  assert.ok(app.includes('favoriteReady?favoriteIds:[],favoritesOnly'));
  assert.ok(app.includes('sortExploreActivities(filterExploreTime(visible, timeFilter, discoveryNow))'));
  assert.ok(app.includes('quickMatches.map(activity => <Pressable key={activity.id}'));
  assert.ok(app.includes('accessibilityLabel={`Open matching activity: ${activity.title}`}'));
  assert.ok(app.includes("onPress={() => openActivityDetails(activity, 'explore')}"));
  assert.ok(app.includes('maxLength={120}'));
  assert.ok(launcher.includes("$expectedSearchMarker = 'Search v20.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP SEARCH'));
});
