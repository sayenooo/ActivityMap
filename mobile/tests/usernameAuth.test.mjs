import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx', import.meta.url), 'utf8');
const vault = readFileSync(new URL('../quickAccountVault.ts', import.meta.url), 'utf8');
const api = readFileSync(new URL('../api.ts', import.meta.url), 'utf8');

test('sign-in accepts a single email/username field and keeps canonical email in secure quick switch', () => {
  assert.ok(app.includes("placeholder={authMode === 'signin' ? 'Email or username' : 'Email address'}"));
  assert.ok(app.includes("{ identifier, password }"));
  assert.ok(app.includes("if (!result.email) throw new Error"));
  assert.ok(app.includes("acceptSession(result, true, verifiedEmail)"));
  assert.ok(app.includes("usingEmail ? { email: identifier, password } : { identifier, password }"));
  assert.ok(app.includes("const verifiedEmail = result.email || (usingEmail ? identifier : undefined)"));
  assert.ok(vault.includes('email: string; refreshToken: string'));
  assert.ok(!vault.includes('password: string'));
});
test('registration has both display name and username fields', () => {
  assert.ok(app.includes('Display name (shown to others)'));
  assert.ok(app.includes('Username (e.g. sayenooo)'));
  assert.ok(app.includes('username: registrationUsername'));
  assert.ok(app.includes('Choose a unique username first.'));
});
test('existing account can edit username without changing display name', () => {
  assert.ok(profile.includes("onSaveName: (displayName: string) => Promise<void>"));
  assert.ok(profile.includes("onSaveUsername: (username: string) => Promise<void>"));
  assert.ok(profile.includes('No username yet'));
  assert.ok(profile.includes('Choose username'));
  assert.ok(app.includes("api<{ username: string }>('/me/username', token, 'PUT'"));
});
test('401 login errors differ from expired session errors', () => {
  assert.ok(api.includes("path === '/auth/login'"));
  assert.ok(api.includes('Invalid email/username or password.'));
  assert.ok(api.includes('Please sign in again.'));
});
