import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const server = readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');
const browser = readFileSync(new URL('../../backend/app/password_reset.js', import.meta.url), 'utf8');

test('a forgot-password button appears alongside sign in and requires an email', () => {
  assert.ok(app.includes('title="Forgot password?"'));
  assert.ok(app.includes('if (!email.trim()) throw new Error'));
  assert.ok(app.includes("api('/auth/forgot-password', undefined, 'POST'"));
  assert.ok(app.includes("Alert.alert('Check your email'"));
  assert.ok(!app.includes('Reset password without email'));
});

test('reset request is enumeration-safe and uses a single approved redirect', () => {
  assert.ok(server.includes("def forgot_password(payload: ForgotPassword"));
  assert.ok(server.includes('status_code=202'));
  assert.ok(server.includes("'redirect_to': _RESET_REDIRECT"));
  assert.ok(server.includes('If this email has an account'));
  assert.ok(!server.includes("body={'email': payload.email}"));
});

test('browser recovery URL fragments are consumed once and never persisted', () => {
  assert.ok(browser.includes("window.location.hash.slice(1)"));
  assert.ok(browser.includes("params.get('type') === 'recovery'"));
  assert.ok(browser.includes('window.history.replaceState'));
  assert.ok(browser.includes("credentials: 'omit'"));
  assert.ok(browser.includes("redirect: 'error'"));
  assert.ok(!browser.includes('localStorage'));
  assert.ok(!browser.includes('sessionStorage'));
  assert.ok(!browser.includes('console.log'));
});

test('reset endpoint does not use an admin key', () => {
  assert.ok(server.includes("json={'password': payload.password}"));
  assert.ok(server.includes("'Authorization': 'Bearer ' + payload.access_token"));
  assert.ok(!server.includes('SUPABASE_SERVICE_ROLE_KEY'));
});
