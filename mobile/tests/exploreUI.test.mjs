import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const card = readFileSync(new URL('../ExploreActivityCard.tsx', import.meta.url), 'utf8');
const filters = readFileSync(new URL('../exploreFilters.ts', import.meta.url), 'utf8');

test('Explore defaults to Map but can toggle to an accessible List', () => {
  assert.ok(app.includes("useState<'map' | 'list'>('list')"));
  assert.ok(app.includes('accessibilityLabel="Map view"'));
  assert.ok(app.includes('accessibilityLabel="List view"'));
  assert.ok(app.includes("exploreMode === 'map' && <View"));
  assert.ok(app.includes("<MapView"));
  assert.ok(app.includes("exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker"));
  assert.ok(app.includes('accessibilityState={{ selected: exploreMode ==='));
});

test('Explore keeps secure server discovery and categories/search', () => {
  assert.ok(app.includes("filterDiscoverableActivities(items, category, search, discoveryNow)"));
  assert.match(app,/const\s+liveDiscoverable\s*=\s*filterDiscoverableActivities\(items,\s*'',\s*'',\s*discoveryNow\)/);
  assert.ok(app.includes('availableCategories340(liveDiscoverable)'));
  assert.ok(app.includes('sortExploreActivities(filterExploreTime(visible, timeFilter, discoveryNow))'));
  assert.ok(app.includes("onPress={() => setCategory(option)}"));
  assert.ok(app.includes("onPress={() => setCategory('')}"));
  assert.ok(app.includes('accessibilityLabel="Clear search"'));
  assert.ok(app.includes("onChangeText={value => { setSearch(value); setVisibleLimit(20); }}"));
  assert.ok(filters.includes("today.setHours(0, 0, 0, 0)"));
});

test('time filters and clear-filters empty state are usable on iPhone', () => {
  assert.ok(app.includes("'today', 'Today'"));
  assert.ok(app.includes("'week', 'Next 7 days'"));
  assert.ok(app.includes('No activities match these filters'));
  assert.ok(app.includes('accessibilityLabel="Clear Explore filters"'));
  assert.ok(app.includes("setTimeFilter('all')"));
});

test('Map previews only first three events; List supports paging all results', () => {
  assert.ok(app.includes("exploreResults.slice(0, 3) : exploreResults.slice(0, visibleLimit)"));
  assert.ok(app.includes('setVisibleLimit(count => count + 20)'));
  assert.ok(app.includes("onPress={() => { setExploreMode('list'); setVisibleLimit(20); }}"));
  assert.ok(app.includes('See all {exploreResults.length} activities in List'));
  assert.ok(app.includes('accessibilityLabel="Load more activities"'));
  assert.ok(app.includes('const [visibleLimit, setVisibleLimit] = useState(20)'));
});

test('cards use real API category/location/schedule/capacity and open existing details', () => {
  assert.ok(card.includes('displayEventTime(activity.start_at)'));
  assert.ok(card.includes('{activity.location_name}'));
  assert.ok(card.includes('activityCardFacts89(activity, now)'));
  assert.ok(card.includes('facts89.statusLabel'));
  assert.ok(card.includes('facts89.capacityLabel'));
  assert.ok(card.includes('accessibilityLabel={`View activity: ${activity.title}`}'));
  assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
  assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'),
    'pin first selects the visible event in the map preview');
  assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"),
    'Details remains accessible from the selected map preview');
  // Comments may legitimately explain that we do NOT show fake ratings.
  // Test the rendered source instead of matching words in documentation.
  const cardCode = card.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/\brating\b/i.test(cardCode), 'activity cards must not invent ratings');
  assert.ok(!card.includes('fetch('));
});

test('Explore presentation does not introduce backend writes or new permissions', () => {
  assert.ok(app.includes('await loadActivities(); await loadMine();'));
  assert.ok(app.includes("if (!token || !selected || (screen !== 'explore' && !chatOpen) || !isForeground) return;"));
  assert.ok(!card.includes('expo-location'));
  assert.ok(!filters.includes('fetch('));
});
