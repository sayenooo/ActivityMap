import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapPinPosition, relativeMapPinId } from '../mapPinBrowser40.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const point = (id,latitude = 37.5503, longitude = 127.0731) => ({id,latitude,longitude});

test('Map Quick Actions v41.0 starts at the first valid filtered pin without tapping the map', () => {
  const visible = [point('bad',NaN,127), point('a'), point('b',37.6,127.2)];
  assert.equal(relativeMapPinId(visible,null,1),'a');
  assert.equal(relativeMapPinId(visible,'a',1),'b');
  assert.equal(relativeMapPinId(visible,'b',1),'a');
  assert.equal(relativeMapPinId([point('invalid',NaN,NaN)],null,1),null);
  assert.deepEqual(mapPinPosition(visible,'a'),{index:0,total:2});
});

test('accessible Browse appears in Map toolbar even with no focused pin', () => {
  assert.ok(app.includes('Map Quick Actions v41.0'));
  const toolbar = app.slice(app.indexOf("{exploreMode === 'map' && <View style={styles.mapToolbar}>"),
    app.indexOf("{exploreMode === 'map' && <View style={styles.mapContainer}"));
  assert.ok(toolbar.includes('accessibilityLabel="Browse visible map activities"'));
  assert.ok(toolbar.includes('disabled={!mapIsReady || visiblePinCount === 0}'),
    'do not animate the map before native readiness or browse empty results');
  assert.ok(toolbar.includes('onPress={() => browseMapPin(1)}'));
  assert.ok(toolbar.includes('accessibilityLabel="Show all visible map pins"'));
  assert.ok(toolbar.includes('onPress={showAllVisiblePins}'));
  assert.ok(!toolbar.includes('openActivityDetails('));
});

test('preview Save is visible only for authenticated users', () => {
  const start=app.indexOf('focusedMapActivity && <View style={styles.mapFocusBanner}');
  const end=app.indexOf('{focusedMapActivity && focusedPinPosition.total > 1',start);
  assert.ok(start>=0 && end>start);
  const preview=app.slice(start,end);
  assert.ok(preview.includes('{!!token && !!userId && <Pressable'));
  assert.ok(preview.includes('Remove focused activity from favorites'));
  assert.ok(preview.includes('Save focused activity to favorites'));
  assert.ok(preview.includes('favoriteIds.includes(focusedMapActivity.id)'));
  assert.ok(preview.includes('onPress={() => openActivityDetails(focusedMapActivity,'));
  assert.ok(!preview.includes('AsyncStorage'));
});

test('map cannot save before favorites load and never claims fake saved state', () => {
  const preview=app.slice(app.indexOf('              <View style={styles.mapFocusActions}>'),
    app.indexOf('            {focusedMapActivity && focusedPinPosition.total > 1'));
  assert.ok(preview.includes('accessibilityState={{ disabled: favoriteBusy || (!favoriteReady && !favoriteError) }}'));
  assert.ok(preview.includes('disabled={favoriteBusy || (!favoriteReady && !favoriteError)}'));
  assert.ok(preview.includes("favoriteError ? 'Retry saved' : 'Loading saves…'"));
  assert.ok(preview.includes("favoriteIds.includes(focusedMapActivity.id) ? '★ Saved' : '☆ Save'"));
});

test('failed favorites fetch offers explicit retry instead of endless loading', () => {
  assert.ok(app.includes("'Retry loading saved activities'"));
  assert.ok(app.includes('if (favoriteError) setFavoriteRefresh(value => value + 1);'));
  assert.ok(app.includes('if (!favoriteReady) {'));
  assert.ok(app.includes("setFavoriteError(reason instanceof Error?reason.message:'Could not load favorites.')"));
  assert.ok(app.includes("api<unknown>('/me/favorite-activities',token)"));
  assert.ok(app.includes('favoriteLoadedFor===userId'));
});

test('Save reuses authorized, server-confirmed Favorites with account separation', () => {
  assert.ok(app.includes('void toggleFavorite(focusedMapActivity.id)'));
  assert.ok(app.includes('if(!token||!userId||favoriteLoadedFor!==userId||favoriteLock.current)return;'));
  assert.ok(app.includes('favorite-activities/'));
  assert.ok(app.includes("if(result?.activity_id!==activityId||typeof result.favorite!=='boolean')"));
  assert.ok(app.includes('if(!sessionEpoch.current.isCurrent(generation))return;'));
  assert.ok(app.includes('setFavoriteIds(before=>normalizeFavoriteIds('));
  assert.ok(app.includes('favoriteReady?favoriteIds:[],favoritesOnly'));
});

test('Details and Save are independent, accessible sibling actions', () => {
  const start=app.indexOf('              <View style={styles.mapFocusActions}>');
  const preview=app.slice(start,app.indexOf('            </View>}',start));
  assert.ok(start>0);
  assert.ok(preview.includes('accessibilityLabel="Open focused activity details"'));
  assert.ok(preview.indexOf('accessibilityLabel="Open focused activity details"') <
    preview.indexOf('Remove focused activity from favorites'));
  assert.match(preview, /<\/Pressable>\s*\{!!token && !!userId && <Pressable\b/,
    'Save must not be nested inside Details');
});

test('Map quick actions preserve authorized filters, original routes and permissions', () => {
  assert.ok(app.includes('relativeMapPinId(exploreResults, mapFocusId, direction)'));
  assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
  assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'));
  assert.ok(app.includes('onShowOnMap={exploreMode ==='));
  assert.ok(app.includes('filterExploreJoinable('));
  assert.ok(app.includes('filterFavoriteActivities('));
  assert.ok(!app.includes('expo-location'));
  assert.ok(launcher.includes("$expectedMapQuickActionsMarker = 'Map Quick Actions v41.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MAP QUICK ACTIONS'));
});
