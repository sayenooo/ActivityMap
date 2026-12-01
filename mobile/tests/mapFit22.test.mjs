import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viewportForVisibleActivities } from '../mapNavigation.ts';

const event = (id, latitude = 37.5503, longitude = 127.0731) =>
  ({ id, latitude, longitude });
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const launcher = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1', import.meta.url), 'utf8');

test('no filtered visible event returns an empty map camera instruction', () => {
  assert.deepEqual(viewportForVisibleActivities([]), { kind: 'empty' });
  assert.deepEqual(viewportForVisibleActivities([
    event('bad-lat', 100, 0), event('bad-long', 0, 200), event('nan', NaN, 0),
  ]), { kind: 'empty' });
});

test('one valid event zooms to its actual location instead of default campus', () => {
  assert.deepEqual(viewportForVisibleActivities([event('seoul', 37.5665, 126.978)]), {
    kind: 'single', region: {
      latitude: 37.5665, longitude: 126.978,
      latitudeDelta: 0.012, longitudeDelta: 0.012,
    },
  });
  assert.deepEqual(viewportForVisibleActivities([
    event('bad', 91, 0), event('seoul', 37.5665, 126.978),
  ]), viewportForVisibleActivities([event('seoul', 37.5665, 126.978)]));
});

test('co-located pins use a single camera region without degenerate bounds', () => {
  const events = [event('club-a', 0, 0), event('club-b', 0, 0), event('club-c', 0, 0)];
  const target = viewportForVisibleActivities(events);
  assert.equal(target.kind, 'single');
  assert.deepEqual(target.region, {
    latitude: 0, longitude: 0, latitudeDelta: 0.012, longitudeDelta: 0.012,
  });
});

test('multiple valid locations return coordinates, preserving order and originals', () => {
  const events = [
    event('sejong', 37.5503, 127.0731),
    event('malformed', Infinity, 3),
    event('gangnam', 37.4979, 127.0276),
    event('elsewhere', 0, 0),
  ];
  const target = viewportForVisibleActivities(events);
  assert.deepEqual(target, {
    kind: 'multiple',
    coordinates: [
      { latitude: 37.5503, longitude: 127.0731 },
      { latitude: 37.4979, longitude: 127.0276 },
      { latitude: 0, longitude: 0 },
    ],
  });
  assert.equal(events.length, 4);
  assert.equal(events[0].id, 'sejong');
});

test('Show all pins uses the current filtered results with a ready native map', () => {
  assert.ok(app.includes('Map v22.0'));
  assert.ok(app.includes('viewportForVisibleActivities(exploreResults)'));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).length'));
  assert.ok(app.includes('accessibilityLabel="Show all visible map pins"'));
  assert.ok(app.includes('onPress={showAllVisiblePins}'));
  assert.ok(app.includes('onMapReady={() => setMapIsReady(true)}'));
  assert.ok(app.includes('setMapIsReady(false); // Details unmounts the map'));
  assert.ok(app.includes("if (exploreMode !== 'map' || screen !== 'explore' || selected || directPeer || joinedChatActivity || chatOpen) setMapIsReady(false)"));
  assert.ok(app.includes("if (!mapIsReady || !exploreMapRef.current || visibleMapViewport.kind === 'empty') return;"));
  assert.ok(app.includes("setMapFocusId(null); // Remove v21.0 highlight"));
  assert.ok(app.includes('animateToRegion(visibleMapViewport.region, 350)'));
  assert.ok(app.includes('fitToCoordinates(visibleMapViewport.coordinates, {'));
  assert.ok(app.includes('edgePadding: { top: 48, right: 48, bottom: 48, left: 48 }'));
  assert.ok(app.includes('disabled={!mapIsReady || visibleMapViewport.kind ==='));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
});

test('map fit retains server discovery, favorites/date filters, and no GPS permission', () => {
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
  assert.ok(app.includes('favoriteReady?favoriteIds:[],favoritesOnly'));
  assert.ok(app.includes('sortExploreActivities(filterExploreTime(visible, timeFilter, discoveryNow))'));
  assert.ok(!readFileSync(new URL('../mapNavigation.ts', import.meta.url), 'utf8').includes('fetch('));
  assert.ok(!app.includes('expo-location'));
  assert.ok(launcher.includes("$expectedMapMarker = 'Map v21.0'"));
  assert.ok(launcher.includes("$expectedFitMarker = 'Map v22.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MAP FIT'));
});
