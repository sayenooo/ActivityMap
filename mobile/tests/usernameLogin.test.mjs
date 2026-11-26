import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx',import.meta.url),'utf8');
const api = readFileSync(new URL('../../backend/app/main.py',import.meta.url),'utf8');
const schema = readFileSync(new URL('../../database/updates/username_login.sql',import.meta.url),'utf8');
const models = readFileSync(new URL('../../backend/app/schemas.py',import.meta.url),'utf8');

test('a single login field sends an email or username, not two separate passwords',()=>{
  assert.ok(app.includes("'Email or username'"));
  assert.ok(app.includes("{ identifier: normalizedEmail, password }"));
  assert.ok(app.includes('acceptSession(result, true, result.email ?? normalizedEmail)'));
  assert.ok(api.includes("def _login_email(identifier: str)"));
  assert.ok(api.includes("login_email_for_username"));
  assert.ok(api.includes("'email': account_email, 'password': payload.password"));
});
test('existing accounts preserve a verified email and rotate saved sessions',()=>{
  assert.ok(app.includes("if (sessionEmail.trim()) setEmail(sessionEmail.trim())"));
  assert.ok(app.includes("void quickVault.current.remember(account)"));
  assert.ok(api.includes("'email': verified_email"));
  assert.ok(models.includes('email: EmailStr | None = None'));
});
test('new registration requests unique username but existing accounts can claim one later',()=>{
  assert.ok(app.includes('accessibilityLabel="Choose username"'));
  assert.ok(app.includes('username: requestedHandle'));
  assert.ok(models.includes('username: str | None = None'));
  assert.ok(app.includes("api<{username: string}>('/me/username', token, 'PUT'"));
  assert.ok(profile.includes('accessibilityLabel="Edit username"'));
  assert.ok(profile.includes('accessibilityLabel="Save username"'));
  assert.ok(profile.includes('Edit display name'));
  assert.ok(profile.includes('member')===false || !profile.includes('member.email'));
});
test('the backend cannot reveal username-associated emails with an untrusted client',()=>{
  assert.ok(schema.includes('private.username_lookup_keys'));
  assert.ok(schema.includes("extensions.digest(p_secret, 'sha256')"));
  assert.ok(schema.includes('revoke all on public.account_usernames from public, anon, authenticated'));
  assert.ok(schema.includes("raise exception 'unauthorized lookup'"));
  assert.ok(!app.includes('USERNAME_LOOKUP_SECRET'));
  assert.ok(!api.includes('SUPABASE_SERVICE_ROLE_KEY'));
});
test('password recovery still explicitly asks for an email',()=>{
  assert.ok(app.includes('For password recovery, enter your email address rather than username.'));
  assert.ok(app.includes("api('/auth/forgot-password', undefined, 'POST'"));
});
