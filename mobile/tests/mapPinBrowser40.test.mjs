import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browsableMapPins, mapPinPosition, relativeMapPinId } from '../mapPinBrowser40.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const map = read('../mapNavigation.ts');
const cards = read('../ExploreActivityCard.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const point = (id, latitude=37.55, longitude=127.07) => ({ id, latitude, longitude });

test('Pin Browser v40.0 keeps only supplied valid visible pins, in existing order', () => {
  const a=point('a'),b=point('b',37.57,127.09),bad=point('bad',91,127),blank=point('');
  const input=[a,bad,a,b,blank,point('invalid',NaN,0),point('off',0,181)];
  assert.deepEqual(browsableMapPins(input),[a,b]);
  assert.deepEqual(input,[a,bad,a,b,blank,point('invalid',NaN,0),point('off',0,181)]);
  assert.deepEqual(browsableMapPins([]),[]);
});

test('previous and next buttons cycle deterministically without fetching hidden events', () => {
  const filtered=[point('first'),point('second'),point('third')];
  assert.equal(relativeMapPinId(filtered,null,1),'first');
  assert.equal(relativeMapPinId(filtered,null,-1),'third');
  assert.equal(relativeMapPinId(filtered,'first',1),'second');
  assert.equal(relativeMapPinId(filtered,'first',-1),'third');
  assert.equal(relativeMapPinId(filtered,'third',1),'first');
  assert.equal(relativeMapPinId(filtered,'third',-1),'second');
  assert.equal(relativeMapPinId(filtered,'hidden',1),'first');
  assert.equal(relativeMapPinId(filtered,'hidden',-1),'third');
  assert.equal(relativeMapPinId([],null,1),null);
  assert.equal(relativeMapPinId([point('bad',Infinity,8)],'bad',1),null);
});

test('index reflects only currently displayed discoverable and valid pins', () => {
  const points=[point('a'),point('bad',-100,22),point('c'),point('d')];
  assert.deepEqual(mapPinPosition(points,'a'),{index:0,total:3});
  assert.deepEqual(mapPinPosition(points,'c'),{index:1,total:3});
  assert.deepEqual(mapPinPosition(points,'d'),{index:2,total:3});
  assert.deepEqual(mapPinPosition(points,'hidden'),{index:-1,total:3});
  assert.deepEqual(mapPinPosition(points,null),{index:-1,total:3});
  assert.deepEqual(mapPinPosition([],null),{index:-1,total:0});
});

test('pin tap previews a real filtered activity instead of navigating away', () => {
  assert.ok(app.includes('Pin Browser v40.0'));
  assert.ok(app.includes('const focusedMapActivity = findVisibleMapFocus(exploreResults, mapFocusId)'));
  assert.ok(app.includes('const focusedPinPosition = mapPinPosition(exploreResults, mapFocusId)'));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
  assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'));
  assert.ok(!app.includes("onPress={() => openActivityDetails(a, 'explore')}"));
  assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"));
  assert.ok(app.includes('accessibilityLabel="Open focused activity details"'));
});

test('map JSX closes cleanly after attribution with no orphan closing brace', () => {
  const endMap = app.indexOf('            </MapView>', app.indexOf('<MapView ref={exploreMapRef}'));
  const endContainer = app.indexOf('          </View>}', endMap);
  assert.ok(endMap > 0 && endContainer > endMap);
  const between = app.slice(endMap, endContainer);
  assert.ok(between.includes('© OpenStreetMap contributors'));
  assert.ok(!/\n\s*}\s*\n/.test(between),
    'stray standalone closing brace after map JSX would break TypeScript');
});

test('selected card shows actual time, venue, registration and visible position below map', () => {
  const preview=app.indexOf('    {focusedMapActivity && <View style={styles.mapFocusBanner}>');
  const nativeMap=app.indexOf('            <MapView ref={exploreMapRef}');
  const endMap=app.indexOf('</MapView>',nativeMap);
  const endPreview=app.indexOf('{focusedMapActivity && focusedPinPosition.total > 1',preview);
  assert.ok(nativeMap>=0 && endMap>nativeMap && preview>endMap && endPreview>preview, 'v307 preview must follow the native map');
  const ui=app.slice(preview,endPreview);
  assert.ok(ui.includes('Pin {focusedPinPosition.index + 1} of {focusedPinPosition.total}'));
  assert.ok(ui.includes('focusedMapFacts93?.statusLabel'));
  assert.ok(ui.includes('focusedMapFacts93?.durationLabel'));
  assert.ok(app.includes('activityCardFacts89(focusedMapActivity, discoveryNow)'));
  assert.ok(ui.includes('focusedMapActivity.title'));
  assert.ok(ui.includes('focusedMapActivity.location_name'));
  assert.ok(ui.includes('displayEventTime(focusedMapActivity.start_at)'));
  assert.ok(ui.includes('onPress={() => openActivityDetails(focusedMapActivity, \'explore\')}'));
  assert.ok(!ui.includes('spots left'));
  assert.ok(!ui.includes('real-time capacity'));
});

test('prev/next browse the exact same filtered results and always have accessible controls', () => {
  assert.ok(app.includes('relativeMapPinId(exploreResults, mapFocusId, direction)'));
  assert.ok(app.includes('if (id) setMapFocusId(id)'));
  assert.ok(app.includes('focusedPinPosition.total > 1'));
  assert.ok(app.includes('accessibilityLabel="Previous map activity"'));
  assert.ok(app.includes('accessibilityLabel="Next map activity"'));
  assert.ok(app.includes('onPress={() => browseMapPin(-1)}'));
  assert.ok(app.includes('onPress={() => browseMapPin(1)}'));
  assert.ok(app.includes('animateToRegion(target, 350)'));
  assert.ok(app.includes("if (mapFocusId && !focusedMapActivity) {"));
  assert.ok(app.includes('setMapFocusId(null); // Remove v21.0 highlight and focused-details banner.'));
});

test('Explore List → Map still focuses a valid event; filter and favorites stay authoritative', () => {
  assert.ok(app.includes('onShowOnMap={exploreMode === \'list\' && hasValidActivityCoordinates(activity)'));
  assert.ok(app.includes('pendingMapScroll.current = exploreMode !== \'map\''));
  assert.ok(app.includes('mainScrollRef.current?.scrollTo({ y, animated: true })'));
  assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
  assert.ok(app.includes('filterFavoriteActivities('));
  assert.ok(app.includes('filterExploreJoinable('));
  assert.ok(app.includes('setVisibleLimit(20)'));
  assert.ok(cards.includes('onPress={() => onOpen(activity)}'));
});

test('pure pin browser cannot request GPS, private account data, or new endpoints', () => {
  const source=read('../mapPinBrowser40.ts');
  assert.ok(source.includes("import { hasValidActivityCoordinates } from './mapNavigation.ts'"));
  assert.ok(!source.includes('fetch('));
  assert.ok(!source.includes('api('));
  assert.ok(!source.includes('SecureStore'));
  assert.ok(!source.includes('expo-location'));
  assert.ok(!source.includes('userId'));
  assert.ok(!app.includes('requestForegroundPermissions'));
  assert.ok(map.includes('hasValidActivityCoordinates'));
  assert.ok(launcher.includes("$expectedPinBrowserMarker = 'Pin Browser v40.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP PIN BROWSER'));
});
