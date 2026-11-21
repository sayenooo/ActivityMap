import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileInitial } from '../profileSummary.ts';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const profile = readFileSync(new URL('../ProfilePanel.tsx', import.meta.url), 'utf8');
const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const sql = readFileSync(new URL('../../database/migrations/20261116_chat_sender_names.sql', import.meta.url), 'utf8');

test('chat shows real sender nickname and safe fallback for historic messages', () => {
  assert.ok(chat.includes('sender_name?: string | null'));
  assert.ok(chat.includes("currentNames[message.sender_id] || message.sender_name?.trim() || 'Participant'"));
  assert.ok(chat.includes('setInterval(() => { void refreshNames(); }, 20_000)'));
  assert.ok(chat.includes('getSenderName(item)'));
  assert.ok(app.includes('sender_name?: string | null'));
  assert.ok(chat.includes('item.sender_id === userId'));
});

test('the profile uses account nickname from verified /me response', () => {
  // The verified /me profile may gain extra public fields (such as username).
  // Check the authenticated endpoint and nickname contract, not the exact DTO text.
  const profileQuery = app.split('\n').find(line => line.includes("('/me', token)"));
  assert.ok(profileQuery?.includes('api<{ id: string;'), 'profile must request authenticated /me');
  assert.ok(profileQuery?.includes('display_name?: string | null'), 'verified profile must include nickname');
  assert.ok(profileQuery?.includes('username?: string | null'), 'verified profile may include username');
  assert.ok(app.includes('setUsername(profile.username || null)'), 'username must come from the same verified profile');
  assert.ok(app.includes("setDisplayName(profile.display_name?.trim() || null)"));
  assert.ok(app.includes('displayName={displayName}'));
  assert.ok(profile.includes('!!preferredName'));
  assert.ok(profile.includes('profileInitial(preferredName, email)'), 'avatar uses a shared initials helper');
  assert.equal(profileInitial('Mia', 'mia@example.com'), 'M');
  assert.equal(profileInitial('', 'mia@example.com'), 'M', 'empty nickname falls back to account email');
  assert.ok(app.includes('setDisplayName(null)'), 'logout/account change must clear prior nickname');
});

test('sender identity comes only from auth.uid and display name is cosmetic', () => {
  assert.ok(sql.includes('auth.uid(),trim(p_content),v_sender_name'));
  assert.ok(sql.includes("auth.jwt()->'user_metadata'->>'display_name'"));
  assert.ok(sql.includes('private.chat_readable(p_activity_id)'));
  assert.ok(sql.includes("v_act.status='CANCELLED'"));
  assert.ok(sql.includes('revoke all on function public.send_message'));
  assert.ok(!sql.includes('grant select on auth.users'));
});
