import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const raw = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const eas = JSON.parse(readFileSync(new URL('../eas.json', import.meta.url), 'utf8'));
const configure = require('../app.config.js');

test('dedicated Android application ID and cross-platform Expo Go preview', () => {
  assert.equal(raw.expo.android.package, 'com.sayenooo.activitymap');
  assert.deepEqual(raw.expo.platforms, ['android', 'ios']);
});

test('EAS preview produces an installable APK using the staged HTTPS API', () => {
  assert.equal(eas.build.preview.distribution, 'internal');
  assert.equal(eas.build.preview.environment, 'preview');
  assert.equal(eas.build.preview.android.buildType, 'apk');
  assert.equal(eas.build.preview.env.EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL,
    'https://activitymap-api-staging.onrender.com');
  assert.equal(eas.build.production, undefined, 'Do not ship staging to the app store');
});

test('Expo Go remains configurable without Google Maps native key', () => {
  const old = process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY;
  try {
    delete process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY;
    const resolved = configure({config: raw.expo});
    assert.equal(resolved.android.package, 'com.sayenooo.activitymap');
    assert.equal((resolved.plugins || []).length, 0);
  } finally {
    if (old === undefined) delete process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY;
    else process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY = old;
  }
});

test('native Google Maps key comes from the build environment, never app.json', () => {
  const key = 'AIza-staging-placeholder-not-a-real-key';
  const old = process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY;
  try {
    process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY = key;
    const resolved = configure({config: raw.expo});
    assert.deepEqual(resolved.plugins, [
      ['react-native-maps', {androidGoogleMapsApiKey: key}],
    ]);
    assert.equal(JSON.stringify(raw.expo).includes(key), false);
    assert.equal(JSON.stringify(eas).includes(key), false);
  } finally {
    if (old === undefined) delete process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY;
    else process.env.ACTIVITYMAP_ANDROID_GOOGLE_MAPS_API_KEY = old;
  }
});
