import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summarizeExploreFilters } from '../compactExploreFilters.ts';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('collapsed filter summary is compact and inactive by default', () => {
  assert.deepEqual(summarizeExploreFilters('all', false, 'relevance'),
    { activeCount: 0, text: 'Any time · Best match' });
});

test('date, open registration and sort are all visible in the folded summary', () => {
  assert.deepEqual(summarizeExploreFilters('today', true, 'title'),
    { activeCount: 3, text: 'Today · Registration open · A–Z' });
  assert.deepEqual(summarizeExploreFilters('week', false, 'soonest'),
    { activeCount: 2, text: 'Next 7 days · Soonest' });
  assert.deepEqual(summarizeExploreFilters('all', true, 'relevance'),
    { activeCount: 1, text: 'Registration open' });
});

test('selected sort is not mistaken for a separate registration state', () => {
  assert.deepEqual(summarizeExploreFilters('all', false, 'title'),
    { activeCount: 1, text: 'A–Z' });
  assert.deepEqual(summarizeExploreFilters('today', false, 'relevance'),
    { activeCount: 1, text: 'Today' });
});

test('Explore 25.0 has one collapsed button with an accessible expanded state', () => {
  assert.ok(app.includes('Compact Filters v25.0'));
  assert.ok(app.includes('const [filtersExpanded, setFiltersExpanded] = useState(false);'));
  assert.ok(app.includes('const compactFilterSummary = summarizeExploreFilters('));
  assert.ok(app.includes('accessibilityLabel={`Filters and sort: ${compactFilterSummary.text}`}'));
  assert.ok(app.includes('setFiltersExpanded(false)'));
  assert.ok(app.includes('accessibilityState={{ expanded: filtersExpanded }}'));
  assert.ok(app.includes('onPress={() => setFiltersExpanded(expanded => !expanded)}'));
  assert.ok(app.includes('numberOfLines={1} style={styles.compactFiltersSummary}'));
  assert.ok(app.includes('{filtersExpanded && <View style={styles.compactFiltersPanel}>'));
  assert.ok(app.includes('compactFilterSummary.activeCount > 0'));
  assert.ok(app.includes('accessibilityLabel="Reset date, registration and sorting"'));
  assert.ok(app.includes("setTimeFilter('all'); setRegistrationOpenOnly(false);"));
  assert.ok(app.includes("setExploreSortMode('relevance'); setVisibleLimit(20);"));
});

test('expanded controls retain actual v24.0 filters, map, search and original card actions', () => {
  assert.ok(app.includes("['all', 'Any time'], ['today', 'Today'], ['week', 'Next 7 days']"));
  assert.ok(app.includes('accessibilityLabel="Registration open only"'));
  assert.ok(app.includes("['relevance', 'Best match']"));
  assert.ok(app.includes("['soonest', 'Soonest']"));
  assert.ok(app.includes("['title', 'A–Z']"));
  assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
  assert.ok(app.includes('const exploreResults = sortExploreResults('));
  assert.ok(app.includes('viewportForVisibleActivities(exploreResults)'));
  assert.ok(app.includes('onShowOnMap={exploreMode === \'list\' && hasValidActivityCoordinates(activity)'));
  assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
  assert.ok(launcher.includes("$expectedCompactMarker = 'Compact Filters v25.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP COMPACT FILTERS'));
});

test('collapsed controls do not use geolocation, a second API or saved preferences', () => {
  const summary = read('../compactExploreFilters.ts');
  assert.ok(!summary.includes('fetch('));
  assert.ok(!summary.includes('SecureStore'));
  assert.ok(!summary.includes('expo-location'));
  assert.ok(!app.includes('expo-location'));
});
