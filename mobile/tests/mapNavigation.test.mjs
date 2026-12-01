import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAMPUS_MAP_REGION, hasValidActivityCoordinates, findVisibleMapFocus, regionForActivity,
} from '../mapNavigation.ts';

const event = (id, latitude = 37.5503, longitude = 127.0731) =>
  ({ id, latitude, longitude, title: id });
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const card = read('../ExploreActivityCard.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('coordinates must be finite and within latitude/longitude limits', () => {
  assert.equal(hasValidActivityCoordinates(event('valid')), true);
  assert.equal(hasValidActivityCoordinates(event('equator', 0, 0)), true);
  for (const value of [NaN, Infinity, -Infinity, 91, -91]) {
    assert.equal(hasValidActivityCoordinates(event('invalid', value, 0)), false);
  }
  for (const value of [181, -181, NaN, Infinity]) {
    assert.equal(hasValidActivityCoordinates(event('invalid', 0, value)), false);
  }
  assert.equal(hasValidActivityCoordinates(null), false);
  assert.equal(hasValidActivityCoordinates(undefined), false);
});

test('map focus never returns an activity outside the currently visible set', () => {
  const visible = [event('a'), event('b', 37.55, 127.08)];
  assert.equal(findVisibleMapFocus(visible, 'b'), visible[1]);
  assert.equal(findVisibleMapFocus(visible, 'unknown'), null);
  assert.equal(findVisibleMapFocus(visible, null), null);
  assert.equal(findVisibleMapFocus([event('bad', 90.1, 20)], 'bad'), null);
  assert.equal(findVisibleMapFocus([], 'a'), null);
});

test('focus region uses real coordinates, valid zoom and immutable campus fallback', () => {
  assert.deepEqual(regionForActivity(event('a', 37.55, 127.08)), {
    latitude: 37.55, longitude: 127.08, latitudeDelta: 0.012, longitudeDelta: 0.012,
  });
  assert.equal(regionForActivity(event('invalid', 100, 0)), null);
  assert.deepEqual(CAMPUS_MAP_REGION, {
    latitude: 37.5503, longitude: 127.0731, latitudeDelta: 0.04, longitudeDelta: 0.04,
  });
});

test('list cards show map action as independent sibling of details pressable', () => {
  assert.ok(card.includes('onShowOnMap?: (activity: ExploreCardEvent) => void'));
  assert.ok(card.includes('accessibilityLabel={`Show ${activity.title} on map`}'));
  assert.ok(card.includes('onPress={() => onShowOnMap(activity)}'));
  assert.ok(card.includes('onPress={() => onOpen(activity)}'));

  // v95 wraps two independent action buttons below the details body.
  // Verify actual sibling boundaries rather than the removed v53 JSX shape.
  const detailsStart = card.indexOf('accessibilityLabel={`View activity: ${activity.title}`}');
  const detailsEnd = card.indexOf('</Pressable>}', detailsStart);
  const actionsStart = card.indexOf('{!preview && !compact && <View style={styles.cardActions95}>');
  const actionsEnd = card.indexOf('</View>}', actionsStart);
  assert.ok(detailsStart > 0 && detailsEnd > detailsStart && actionsStart > detailsEnd);
  assert.ok(actionsEnd > actionsStart);
  const actions = card.slice(actionsStart, actionsEnd);
  assert.equal(actions.split('<Pressable ').length - 1, 2);
  assert.equal(actions.split('</Pressable>').length - 1, 2);
  assert.ok(actions.includes('onPress={() => onOpen(activity)}'),
    'the registration-review button opens Details, not Join');
  assert.ok(actions.includes('!!onShowOnMap && <Pressable'),
    'the map button only appears when a map callback is supplied');
  assert.ok(actions.includes('onPress={() => onShowOnMap(activity)}'),
    'the map button has its own callback, separate from Details');
  assert.ok(card.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'),
    'draft previews must remain non-interactive');
});

test('Explore map focuses selected visible event, scrolls to it and retains safe markers', () => {
  assert.ok(app.includes('Map v21.0'));
  assert.ok(app.includes('findVisibleMapFocus(exploreResults, mapFocusId)'));
  assert.ok(app.includes('if (mapFocusId && !focusedMapActivity) {'));
  assert.ok(app.includes("if (exploreMode === 'map' && mapIsReady) exploreMapRef.current?.animateToRegion(CAMPUS_MAP_REGION, 350)"));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
  assert.ok(app.includes('initialRegion={focusedMapRegion}'));
  assert.ok(app.includes('animateToRegion(target, 350)'));
  assert.ok(app.includes('pendingMapScroll.current = exploreMode !=='));
  assert.ok(app.includes('mainScrollRef.current?.scrollTo({ y, animated: true })'));
  assert.ok(app.includes('pinColor={focusedMapActivity?.id === a.id'));
  assert.ok(app.includes('onShowOnMap={exploreMode === \'list\' && hasValidActivityCoordinates(activity)'));
  assert.ok(app.includes('accessibilityLabel="Open focused activity details"'));
  assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"));
  assert.ok(launcher.includes("$expectedMapMarker = 'Map v21.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MAP'));
});

test('map interactions do not add geolocation permissions or new API access', () => {
  assert.ok(!card.includes('expo-location'));
  assert.ok(!read('../mapNavigation.ts').includes('fetch('));
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
  assert.ok(app.includes('favoriteReady?favoriteIds:[],favoritesOnly'));
});
