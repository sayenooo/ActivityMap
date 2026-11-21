import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { incomingFriendRequestCount, friendRequestBadge } from '../friendRequests38.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../App.tsx');
const profile = read('../ProfilePanel.tsx');
const friends = read('../FriendsPanel.tsx');
const tabs = read('../BottomTabs.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const person = (id, status) => ({
  user_id:id, display_name:'Member', status, updated_at:'2026-11-17T10:00:00Z',
});

test('Social Requests 38.0 counts only validated authenticated incoming rows', () => {
  assert.equal(incomingFriendRequestCount([]), 0);
  assert.equal(incomingFriendRequestCount([
    person('A', 'friends'), person('B', 'incoming'),
    person('C', 'outgoing'), person('D', 'incoming'),
  ]), 2);
  assert.equal(incomingFriendRequestCount([
    person('B','incoming'), person('B','incoming'), person('B','friends'),
  ]), 1, 'duplicate IDs cannot inflate a badge');
  assert.equal(incomingFriendRequestCount([person('E','outgoing')]), 0);
});

test('malformed or denied server lists cannot create fake zero or unread badges', () => {
  for (const invalid of [null, undefined, 1, {}, '[]', [null], [person('x','blocked')],
    [{user_id:'x',status:'incoming'}]]) {
    assert.equal(incomingFriendRequestCount(invalid), null);
  }
  for (const invalid of [null, undefined, 0, -1, 0.5, Number.NaN,
    Number.POSITIVE_INFINITY, '3']) {
    assert.equal(friendRequestBadge(invalid), null);
  }
  assert.equal(friendRequestBadge(1),'1');
  assert.equal(friendRequestBadge(25),'25');
  assert.equal(friendRequestBadge(99),'99');
  assert.equal(friendRequestBadge(100),'99+');
});

test('Profile tab badge uses pending friend count without changing chat unread behavior', () => {
  assert.ok(tabs.includes("import { friendRequestBadge } from './friendRequests38'"));
  assert.ok(tabs.includes('profileRequests?: number | null'));
  assert.ok(tabs.includes("tab.key === 'profile' && friendRequestBadge(profileRequests) !== null"));
  assert.ok(tabs.includes("tab.key === 'profile' ? friendRequestBadge(profileRequests)"));
  assert.ok(tabs.includes("tab.key === 'chats' ? totalUnread"));
  assert.ok(tabs.includes('accessibilityRole="tab"'));
  assert.ok(tabs.includes('99+'));
  assert.ok(app.includes('profileRequests={incomingFriendRequests}'));
  assert.ok(app.includes('joinedUnread={joinedUnread} organizerUnread={organizerUnread} totalUnread={combinedUnread}'));
});

test('foreground-only polling is credential-bound and ignores late responses', () => {
  const start = app.indexOf('  // Social Requests v38.0');
  const end = app.indexOf('  // Chat inbox includes both', start);
  const code = app.slice(start,end);
  assert.ok(start>0 && end>start);
  assert.ok(code.includes('if (!token || !userId || !isForeground) return;'));
  assert.ok(code.includes('setIncomingFriendRequests(null)'));
  assert.ok(code.includes("api<unknown>('/me/friends', token)"));
  assert.ok(code.includes('incomingFriendRequestCount(response)'));
  assert.ok(code.includes('sessionEpoch.current.snapshot()'));
  assert.ok(code.includes('active && sessionEpoch.current.isCurrent(generation)'));
  assert.ok(code.includes('if (inFlight) return;'));
  assert.ok(code.includes('setInterval(() => { void refreshFriendRequests(); }, 60_000)'));
  assert.ok(code.includes('active = false; clearInterval(timer)'));
  assert.ok(code.includes('[token, userId, isForeground, friendRequestsRefreshTick]'));
  assert.ok(!code.includes('SecureStore'));
  assert.ok(!code.includes('raw_user_meta_data'));
});

test('Profile banner focuses Requests and scrolls to authenticated friend section', () => {
  assert.ok(profile.includes('Social Requests v38.0'));
  assert.ok(profile.includes('accessibilityLabel="Review incoming friend requests"'));
  assert.ok(profile.includes('incomingRequests > 0'));
  assert.ok(profile.includes("setFriendRequestsFocusTick(tick => tick + 1)"));
  assert.ok(profile.includes('onScrollToRequests?.(friendSectionY)'));
  assert.ok(profile.includes('onLayout={event => setFriendSectionY(event.nativeEvent.layout.y)}'));
  assert.ok(profile.includes("initialView={incomingRequests !== null && incomingRequests > 0 ? 'requests' : 'all'}"));
  assert.ok(profile.includes('focusRequestsTick={friendRequestsFocusTick} onChanged={onFriendsChanged}'));
  assert.ok(app.includes('onScrollToRequests={sectionY => mainScrollRef.current?.scrollTo({'));
  assert.ok(app.includes('incomingRequests={incomingFriendRequests}'));
});

test('FriendsPanel prioritizes requests without auto-accepting and refreshes after explicit commands', () => {
  assert.ok(friends.includes('Social Requests v38.0'));
  assert.ok(friends.includes("useState<ConnectionView>(initialView)"));
  assert.ok(friends.includes("if (focusRequestsTick > 0) setConnectionView('requests')"));
  assert.ok(friends.includes('onChanged?.()'));
  assert.ok((friends.match(/onChanged\?\.\(\)/g)||[]).length === 2);
  assert.ok(friends.includes("api<Friendship>('/me/friends/action', token, 'POST'"));
  assert.ok(friends.includes("Alert.alert('Remove friend?'"));
  assert.ok(friends.includes("Alert.alert('Block this person?'"));
  assert.ok(app.includes('onFriendsChanged={() => setFriendRequestsRefreshTick(current => current + 1)}'));
});

test('Profile privacy, account boundaries and existing communication remain intact', () => {
  const helper = read('../friendRequests38.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('email'));
  assert.ok(!helper.includes('phone'));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!app.includes('expo-notifications'));
  assert.ok(profile.includes('Share About me with activity members'));
  assert.ok(profile.includes('Share profile photo with activity members'));
  assert.ok(profile.includes('Sign out · Forget saved accounts'));
  assert.ok(profile.includes('onMessage={onOpenDirectMessage}'));
  assert.ok(friends.includes("api<unknown>('/me/blocks', token)"));
});

test('Windows launcher rejects stale v38 checkout before showing QR', () => {
  assert.ok(launcher.includes("$expectedSocialRequestsMarker = 'Social Requests v38.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP SOCIAL REQUESTS'));
});
