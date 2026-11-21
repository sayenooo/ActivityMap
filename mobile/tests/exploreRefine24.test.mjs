import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  filterExploreJoinable, rankExploreSearch, sortExploreActivities,
  sortExploreResults, filterExploreTime,
} from '../exploreFilters.ts';
import { filterDiscoverableActivities } from '../discovery.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const activity = (id, overrides = {}) => ({
  id, title: id, description: 'Campus activity', category: 'Social',
  location_name: 'Sejong University',
  start_at: '2026-11-18T10:00:00Z',
  end_at: '2026-11-18T12:00:00Z',
  status: 'ACTIVE', registration_open: true, ...overrides,
});

test('registration open only uses authoritative boolean plus active, not-ended state', () => {
  const events = [
    activity('open'), activity('closed', { registration_open: false }),
    activity('cancelled', { status: 'CANCELLED' }),
    activity('ended', { end_at: '2026-11-17T12:00:00Z' }),
    activity('spoof', { registration_open: 'true' }),
    activity('missing', { registration_open: undefined }),
    activity('malformed', { end_at: 'invalid' }),
  ];
  assert.equal(filterExploreJoinable(events, false, now), events);
  assert.deepEqual(filterExploreJoinable(events, true, now).map(e => e.id), ['open']);
  assert.deepEqual(filterExploreJoinable(events, true, Number.NaN), []);
  assert.equal(events.length, 7);
});

test('default Best match preserves Search 20.0 relevance, not just chronological order', () => {
  const events = [
    activity('location', { title: 'Campus coffee', location_name: 'Sejong Lacrosse', start_at: '2026-11-18T08:00:00Z' }),
    activity('exact', { title: 'Lacrosse', start_at: '2026-11-18T12:00:00Z' }),
    activity('prefix', { title: 'Lacrosse practice', start_at: '2026-11-18T11:00:00Z' }),
  ];
  const chronological = sortExploreActivities(events);
  const ranked = rankExploreSearch(chronological, 'lacrosse');
  assert.deepEqual(sortExploreResults(ranked, 'relevance').map(e => e.id), ['exact','prefix','location']);
  assert.equal(sortExploreResults(ranked, 'relevance'), ranked);
});

test('Soonest explicitly overrides search relevance and never mutates source', () => {
  const events = [
    activity('late', { title: 'Lacrosse practice', start_at: '2026-11-20T10:00:00Z' }),
    activity('early', { title: 'Lacrosse club', start_at: '2026-11-18T10:00:00Z' }),
  ];
  const sorted = sortExploreResults(events, 'soonest');
  assert.deepEqual(sorted.map(e => e.id), ['early','late']);
  assert.deepEqual(events.map(e => e.id), ['late','early']);
});

test('A–Z ignores case and accent marks and breaks ties by schedule and id', () => {
  const events = [
    activity('z', { title: 'Zoo', start_at: '2026-11-18T11:00:00Z' }),
    activity('b', { title: 'Café', start_at: '2026-11-18T10:00:00Z' }),
    activity('a', { title: 'cafe', start_at: '2026-11-18T10:00:00Z' }),
    activity('x', { title: 'Art', start_at: '2026-11-18T14:00:00Z' }),
  ];
  assert.deepEqual(sortExploreResults(events, 'title').map(e => e.id), ['x','a','b','z']);
  assert.equal(events[0].id,'z');
});

test('A–Z is deterministic for malformed time records with identical titles', () => {
  const events = [
    activity('b', { title: 'Yoga', start_at: 'invalid' }),
    activity('a', { title: 'Yoga', start_at: 'invalid' }),
  ];
  assert.deepEqual(sortExploreResults(events, 'title').map(e => e.id), ['a','b']);
});

test('end-to-end display pipeline cannot resurrect hidden or non-joinable activities', () => {
  const events = [
    activity('available', { title: 'Running', category: 'Sports' }),
    activity('closed', { title: 'Running', category: 'Sports', registration_open: false }),
    activity('cancelled', { title: 'Running', category: 'Sports', status: 'CANCELLED' }),
    activity('expired', { title: 'Running', category: 'Sports', end_at: '2026-11-17T11:59:59Z' }),
    activity('unrelated', { title: 'Chess', category: 'Sports' }),
  ];
  const filtered = filterDiscoverableActivities(events, 'Sports', 'Running', now);
  const chronological = sortExploreActivities(filterExploreTime(filtered, 'all', now));
  const result = sortExploreResults(rankExploreSearch(
    filterExploreJoinable(chronological, true, now), 'Running'), 'title');
  assert.deepEqual(result.map(a=>a.id), ['available']);
});

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('Explore 24.0 controls drive one shared list for quick matches, map and cards', () => {
  assert.ok(app.includes('Filters v24.0'));
  assert.ok(app.includes("const [registrationOpenOnly, setRegistrationOpenOnly] = useState(false)"));
  assert.ok(app.includes("const [exploreSortMode, setExploreSortMode] = useState<ExploreSortMode>('relevance')"));
  assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
  assert.ok(app.includes('const exploreResults = sortExploreResults('));
  assert.ok(app.includes('const quickMatches = search.trim().length >= 2 ? exploreResults.slice(0, 3) : [];'));
  assert.ok(app.includes('viewportForVisibleActivities(exploreResults)'));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
  assert.ok(app.includes("exploreResults.slice(0, 3) : exploreResults.slice(0, visibleLimit)"));
  assert.ok(app.includes('accessibilityLabel="Registration open only"'));
  assert.ok(app.includes('accessibilityState={{ checked: registrationOpenOnly }}'));
  assert.ok(app.includes("['relevance', 'Best match']"));
  assert.ok(app.includes("['soonest', 'Soonest']"));
  assert.ok(app.includes("['title', 'A–Z']"));
  assert.ok(app.includes("setExploreSortMode('relevance')"));
  assert.ok(app.includes("setRegistrationOpenOnly(false)"));
  assert.ok(launcher.includes("$expectedRefineMarker = 'Filters v24.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP FILTERS'));
});

test('filter/sort presentation does not request contacts, GPS or backend modifications', () => {
  const filters = read('../exploreFilters.ts');
  assert.ok(!filters.includes('fetch('));
  assert.ok(!filters.includes('expo-location'));
  assert.ok(!app.includes('expo-location'));
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
});
