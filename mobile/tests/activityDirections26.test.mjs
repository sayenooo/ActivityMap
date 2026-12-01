import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { directionsUrlForActivity } from '../activityDirections.ts';

const event = (latitude = 37.5503, longitude = 127.0731, extra = {}) => ({
  id: 'event-1', latitude, longitude, ...extra,
});
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const details = read('../ActivityDetailsPanel.tsx');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');

test('Directions builds a provider-supported HTTPS destination from event coordinates', () => {
  assert.equal(directionsUrlForActivity(event()),
    'https://www.google.com/maps/dir/?api=1&destination=37.5503%2C127.0731');
  assert.equal(directionsUrlForActivity(event(-33.8688, 151.2093)),
    'https://www.google.com/maps/dir/?api=1&destination=-33.8688%2C151.2093');
  assert.equal(directionsUrlForActivity(event(0, 0)),
    'https://www.google.com/maps/dir/?api=1&destination=0%2C0');
});

test('Directions rejects missing, nonfinite and out-of-range pins', () => {
  for (const invalid of [null, undefined, event(91, 0), event(-91, 0),
    event(0, 181), event(0, -181), event(NaN, 0), event(Infinity, 10),
    event(-Infinity, 10), event(0, NaN), event('37.5', 127.1)]) {
    assert.equal(directionsUrlForActivity(invalid), null);
  }
});

test('Directions URL never includes title, place text, identity or user origin', () => {
  const malicious = event(37.5, 127.1, {
    title: 'hello&origin=private', location_name: 'Private address',
    organizer_id: 'user-secret', user_email: 'private@example.com',
  });
  const url = directionsUrlForActivity(malicious);
  assert.equal(url, 'https://www.google.com/maps/dir/?api=1&destination=37.5%2C127.1');
  assert.ok(!url.includes('origin='));
  assert.ok(!url.includes('Private'));
  assert.ok(!url.includes('user-secret'));
  assert.ok(!url.includes('hello'));
});

test('Details has a separate route button for genuine pins and handles opening failure', () => {
  assert.ok(details.includes("import { directionsUrlForActivity } from './activityDirections'"));
  assert.ok(details.includes('const directionsUrl = directionsUrlForActivity(activity)'));
  assert.ok(details.includes('const hasCoordinates = directionsUrl !== null'));
  assert.ok(details.includes('{hasCoordinates && <View style={styles.card}>'));
  assert.ok(details.includes('accessibilityLabel="Get directions to activity"'));
  assert.ok(details.includes('accessibilityHint="Opens external maps with the activity destination"'));
  assert.ok(details.includes('onPress={() => void openDirections()}'));
  assert.ok(details.includes('await Linking.openURL(url)'));
  assert.ok(details.includes("Alert.alert('Could not open maps'"));
  assert.ok(details.includes('Opens an external maps app · choose your route there'));
  assert.ok(details.includes('Directions v26.0'));
  assert.ok(launcher.includes("$expectedDirectionsMarker = 'Directions v26.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP DIRECTIONS'));
});

test('Directions does not ask for GPS permission or pretend to calculate a route', () => {
  const helper = read('../activityDirections.ts');
  assert.ok(helper.includes("hasValidActivityCoordinates"));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!details.includes('expo-location'));
  assert.ok(!details.includes('requestForegroundPermissions'));
  assert.ok(!app.includes('expo-location'));
  assert.ok(details.includes("canShowChat(joined, organizer, chat?.status==='ACTIVE') && chatWindowOpen300"));
  assert.ok(details.includes('const chatWindowOpen300 = chatWindowOpen119(activity, clock307)'));
  assert.ok(details.includes('onPress={joinOrConfirmLeave}'));
  assert.ok(details.includes('onJoinLeave();'));
  assert.ok(details.includes("Alert.alert('Leave this activity?'"));
  assert.ok(details.includes("onPress: () => onLeaveConfirmed(activity.id)"));
  assert.ok(details.includes('onPress={onToggleFavorite}'));
});
