import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const vault = readFileSync(new URL('../sessionVault.ts', import.meta.url), 'utf8');
const script = readFileSync(new URL('../../scripts/check_mobile_sdk.cjs', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('Expo SDK 58 native secure-store dependency is declared and checked before QR', () => {
  assert.equal(manifest.dependencies['expo-secure-store'], '~58.0.3');
  assert.ok(script.includes("node_modules/expo-secure-store/package.json"));
  assert.ok(script.includes("Object.entries(manifest.dependencies ?? {})"));
});

test('app restores through backend refresh, never trusts a saved access token', () => {
  assert.ok(app.includes("import * as SecureStore from 'expo-secure-store'"));
  assert.ok(app.includes('new SessionVault(SecureStore)'));
  assert.ok(app.includes('const saved = await sessionVault.current.load()'));
  assert.ok(app.includes("api<AuthSession>('/auth/refresh'"));
  assert.ok(app.includes('saved.refreshToken'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(!vault.includes('accessToken'), 'vault must never store short-lived access tokens');
});

test('sign-out erases secure storage and clears the displayed account', () => {
  const logout = app.slice(app.indexOf('  function logout() {'), app.indexOf('  const visible ='));
  assert.ok(logout.includes('sessionEpoch.current.invalidate()'));
  assert.ok(logout.includes('sessionVault.current.clear()'));
  assert.ok(logout.includes("setEmail('')"));
  assert.ok(logout.includes('setRefreshToken(undefined)'));
});

test('invalid sessions are deleted, network failures keep recoverable credentials', () => {
  assert.ok(app.includes("reason.message === 'Please sign in again.'"));
  assert.ok(app.includes("await sessionVault.current.clear()"));
  assert.ok(app.includes('Saved sign-in could not be restored.'));
  assert.ok(app.includes('setRestoringSession(false)'));
  assert.ok(app.includes('restoringSession ? <View'));
});
