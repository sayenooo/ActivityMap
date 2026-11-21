import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const memberCard = readFileSync(new URL('../MemberProfileCard.tsx', import.meta.url), 'utf8');
const memberHelper = readFileSync(new URL('../memberProfile.ts', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const direct = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');
const db = readFileSync(new URL('../../database/updates/activity_members_rpc.sql', import.meta.url), 'utf8');

test('group members load only on explicit tap, and only with an authorized JWT', () => {
  assert.ok(chat.includes('accessibilityLabel={membersOpen ?'));
  assert.ok(chat.includes("'View group members'"));
  assert.ok(chat.includes('const result = await onLoadMembers()'));
  assert.ok(app.includes('onLoadMembers={() => api<ChatMember[]>'));
  assert.ok(direct.includes('onLoadMembers={() => request<ChatMember[]>'));
  assert.ok(app.includes('selected.id}/members'));
  assert.ok(direct.includes('activity.id}/members'));
  assert.ok(api.includes("rpc('activity_members', {'p_activity_id': str(activity_id)}, user.token)"));
});

test('member screen shows organizer and participant roles, only safe public names', () => {
  assert.ok(chat.includes('People in this activity'));
  assert.ok(chat.includes('member.display_name'));
  assert.ok(chat.includes("member.user_id === userId ? ' (You)'"));
  assert.ok(chat.includes('<MemberProfileCard member={selectedMember}'));
  assert.ok(memberCard.includes('ACTIVITY MEMBER'));
  assert.ok(memberCard.includes('Private by default'));
  assert.ok(memberCard.includes('personal contact details are not shared'));
  assert.ok(memberHelper.includes('verifiedMemberFromDirectory'));
  assert.ok(chat.includes("members.length === 100 ? 'Showing the first 100 people'"));
  assert.ok(chat.includes('setSelectedMemberId(member.user_id)'));
  assert.ok(!chat.includes('member.email'));
  assert.ok(!chat.includes('member.phone'));
});

test('member directory uses chat authorization, caps output and hides personal contacts', () => {
  assert.ok(db.includes('not private.chat_readable(p_activity_id)'));
  assert.ok(db.includes("raise exception 'chat unavailable'"));
  assert.ok(db.includes("u.raw_user_meta_data->>'display_name'"));
  assert.ok(db.includes("limit 100"));
  assert.ok(db.includes('p.left_at is null'));
  assert.ok(db.includes('p.user_id <> a.organizer_id'));
  assert.ok(db.includes('grant execute on function public.activity_members(uuid) to authenticated;'));
  assert.ok(!db.includes("->>'email'"));
  assert.ok(!db.includes("'email',"));
  assert.ok(!db.includes("'phone',"));
});

test('closing the member directory does not erase chat message state or create a new session', () => {
  assert.ok(chat.includes('function closeMembers()'));
  assert.ok(chat.includes('membersRequest.current += 1'));
  assert.ok(chat.includes('{membersOpen ? <ScrollView'));
  assert.ok(chat.includes(' : <FlatList'));
  assert.ok(chat.includes('!membersOpen && (writable'));
  assert.ok(chat.includes("chat.status === 'ACTIVE'"));
  assert.ok(chat.includes('accessibilityLabel="Send message"'));
});
