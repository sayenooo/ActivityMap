import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx', import.meta.url), 'utf8');

test('profile has an accessible, validated editor with cancel and error feedback', () => {
  assert.ok(profile.includes('accessibilityLabel="Edit display name"'));
  assert.ok(profile.includes('accessibilityLabel="Save display name"'));
  assert.ok(profile.includes('maxLength={80}'));
  assert.ok(profile.includes("value={draft} onChangeText={setDraft}"));
  assert.ok(profile.includes('onSaveName(value)'));
  assert.ok(profile.includes('setEditing(false)'));
  assert.ok(profile.includes('setError(reason instanceof Error'));
  assert.ok(profile.includes('disabled={!userId}'));
});

test('profile edits use authenticated caller endpoint and refresh JWT for chat display name', () => {
  assert.ok(app.includes("api<{ id: string; display_name: string }>('/me', token, 'PUT'"));
  assert.ok(app.includes('{ display_name: value }'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(app.includes('updated.id !== userId'));
  assert.ok(app.includes('setDisplayName(updated.display_name)'));
  assert.ok(app.includes("api<AuthSession>('/auth/refresh', undefined, 'POST'"));
  assert.ok(app.includes('await rotateActiveSession311(generation)'));
  assert.ok(app.includes('activeRefresh311.current===captured'));
  assert.ok(app.includes('acceptSession(session,false,captured.email)'));
  assert.ok(app.includes('onSaveName={saveProfileName}'));
});
