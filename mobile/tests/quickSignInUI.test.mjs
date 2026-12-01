import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url),'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx', import.meta.url),'utf8');
const secureVault = readFileSync(new URL('../quickAccountVault.ts', import.meta.url),'utf8');

test('saved test accounts require a deliberate tap and use refresh, never stored passwords',()=>{
  assert.ok(app.includes('Saved accounts on this device'));
  assert.ok(app.includes('quickEmails.map(savedEmail =>'));
  assert.ok(app.includes('accessibilityLabel={`Sign in as ${savedEmail}`}'));
  assert.ok(app.includes('const saved = await quickVault.current.get(savedEmail)'));
  assert.ok(app.includes("api<AuthSession>('/auth/refresh', undefined, 'POST'"));
  assert.ok(app.includes('{ refresh_token: saved.refreshToken }'));
  assert.ok(app.includes('acceptSession(renewed, true, saved.email)'));
  assert.ok(!secureVault.includes('password: '), 'vault must not persist password fields');
  assert.ok(!secureVault.includes('AsyncStorage.setItem('), 'never save credentials in plaintext storage');
});

test('switch account retains saved tokens but resets the active authenticated state',()=>{
  assert.ok(profile.includes('accessibilityLabel="Switch account"'));
  assert.ok(app.includes('onSwitchAccount={() => { void switchAccount(); }}'));
  assert.ok(app.includes('async function switchAccount()'));
  assert.ok(app.includes('clearLiveAccount()'));
  assert.ok(app.includes('await sessionVault.current.clear()'));
  assert.ok(app.includes('setQuickEmails(await quickVault.current.listEmails())'));
  assert.ok(app.includes('setUserId(undefined)'));
  assert.ok(app.includes("setScreen('explore')"));
});
test('full sign out erases all remembered accounts on the device',()=>{
  assert.ok(profile.includes('Sign out · Forget saved accounts'));
  assert.ok(app.includes('setQuickEmails([])'));
  assert.ok(app.includes('quickVault.current.clear()'));
  assert.ok(app.includes('sessionVault.current.clear()'));
  assert.ok(secureVault.includes('this.storage.deleteItemAsync(KEY)'));
  assert.ok(secureVault.includes('const MAX = 3'));
});

test('expired saved account is deleted without deleting other accounts',()=>{
  assert.ok(app.includes('const emails = await quickVault.current.forget(saved.email)'));
  assert.ok(app.includes('const emails = await quickVault.current.forget(expiredEmail)'));
  assert.ok(app.includes('This saved login expired. Use your password once'));
  assert.ok(app.includes('if (isSessionRejected326(reason))'));
  assert.ok(app.includes('void expireSession(captured?.email??email)'));
  assert.ok(app.includes("sessionEpoch.current.invalidate()"));
});

test('iPhone AutoFill and clean login/register forms avoid unnecessary typing',()=>{
  assert.ok(app.includes('autoComplete="email" textContentType="username"'));
  assert.ok(app.includes("'current-password'"));
  assert.ok(app.includes("'new-password'"));
  assert.ok(app.includes("authMode === 'register' && <TextInput"));
  assert.ok(app.includes('title="Create account"'));
  assert.ok(app.includes('title="Back to sign in"'));
  assert.ok(app.includes("if (!token) { setUserId(undefined)"));
});
