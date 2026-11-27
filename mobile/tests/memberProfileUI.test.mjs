import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chat=readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const card=readFileSync(new URL('../MemberProfileCard.tsx', import.meta.url), 'utf8');
const helper=readFileSync(new URL('../memberProfile.ts', import.meta.url), 'utf8');
const app=readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const direct=readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const api=readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');

test('tapping the sender name loads a membership-verified profile, not a message snapshot',()=>{
  assert.ok(chat.includes('accessibilityLabel={`View member profile: ${getSenderName(item)}`}'));
  assert.ok(chat.includes('onPress={() => { closeSearch(); void openMembers(item.sender_id, true); }}'));
  assert.ok(chat.includes('const result = await onLoadMembers()'));
  assert.ok(chat.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
  assert.ok(chat.includes('setMembers([]);'), 'discard old account profile data during fetch');
  assert.ok(chat.includes('This member profile is unavailable in the current activity directory.'));
  assert.ok(!card.includes('sender_name'), 'a historical sender name cannot forge a public profile');
});

test('member directory and message shortcuts reach the same profile with clear back behavior',()=>{
  assert.ok(chat.includes('onPress={() => { setSelectedMemberId(member.user_id); setProfileFromMessage(false); }}'));
  assert.ok(chat.includes("profileFromMessage ? 'Back to chat' : 'Back to members'"));
  assert.ok(chat.includes('if (profileFromMessage) closeMembers()'));
  assert.ok(chat.includes('else setSelectedMemberId(null)'));
  assert.ok(chat.includes('membersRequest.current += 1'), 'closing invalidates pending member queries');
  assert.ok(chat.includes('<MemberProfileCard member={selectedMember}'));
  assert.ok(card.includes('accessibilityLabel={backLabel}'));
});

test('sender profile access does not hijack message bubble reactions or swipe-to-reply',()=>{
  // Long-press must still reveal reactions, without opening Edit on release.
  assert.ok(chat.includes('onLongPress={event => {'));
  assert.ok(chat.includes("if(!item.id.startsWith('local-')){"));
  assert.ok(chat.includes('longPressHandled.current=true;'));
  assert.ok(chat.includes('if(swipeHandled.current||longPressHandled.current)'));
  // v128 routes both horizontal gestures through one scroll-safe classifier.
  assert.ok(chat.includes('const gesture=messageSwipe128(dx,dy,'));
  assert.ok(chat.includes("if(gesture==='reply'){"));
  assert.ok(chat.includes('setReplyTo(item); setActionMessage(null);'));
  assert.ok(chat.includes('swipeHandled.current=true;'));
  assert.ok(chat.includes('longPressHandled.current || multiTouch239.current ||'));
  assert.ok(chat.includes("item.id.startsWith('local-')){"));
  assert.ok(chat.includes("}else if(gesture==='heart'){"));
  assert.ok(chat.includes('<MessageActionPopover180 visible={!!actionMessage&&!membersOpen&&messageScope180===photoScope124}'));
  assert.ok(chat.includes('onPress={sendSelectedReply}'));
  assert.ok(chat.includes('submitBehavior="newline"'));
  assert.ok(chat.includes('!membersOpen && (writable'));
});

test('member profiles show a name, group role and activity only; never private contacts',()=>{
  assert.ok(card.includes('{member.display_name}'));
  assert.ok(card.includes('{member.role}'));
  assert.ok(card.includes('{activityTitle}'));
  assert.ok(card.includes('memberAvatarInitial(member.display_name)'));
  assert.ok(card.includes('Private by default'));
  assert.ok(!card.includes('member.email'));
  assert.ok(!card.includes('member.phone'));
  assert.ok(!card.includes('member.user_id'));
  assert.ok(helper.includes("return { user_id: member.user_id, display_name: name, role: member.role }"));
});

test('both real chat routes use existing authenticated member endpoint with no new API writes',()=>{
  assert.ok(app.includes('onLoadMembers={() => api<ChatMember[]>'));
  assert.ok(direct.includes('onLoadMembers={() => request<ChatMember[]>'));
  assert.ok(api.includes("rpc('activity_members', {'p_activity_id': str(activity_id)}, user.token)"));
  assert.ok(!chat.includes('/public-profile'));
  assert.ok(!chat.includes('/profile/'));
  assert.ok(!card.includes('fetch('));
  assert.ok(!card.includes('POST'));
});
