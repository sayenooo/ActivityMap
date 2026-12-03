import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connectionCounts, filterFriendConnections } from '../friendConnections37.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const friendsPanel = read('../FriendsPanel.tsx');
const profile = read('../ProfilePanel.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const entry = (user_id, display_name, status) => ({
  user_id, display_name, status, updated_at: '2026-11-17T10:00:00Z',
});
const graph = [
  entry('1', 'Anna María', 'friends'),
  entry('2', 'Michael Chen', 'incoming'),
  entry('3', 'Ana Rivers', 'outgoing'),
  entry('4', 'Kamilya', 'friends'),
];

test('Social Connections 37.0 counts only server-provided relationship states', () => {
  assert.deepEqual(connectionCounts(graph), {
    friends: 2, incoming: 1, outgoing: 1, requests: 2,
  });
  assert.deepEqual(connectionCounts([]), {
    friends: 0, incoming: 0, outgoing: 0, requests: 0,
  });
  assert.equal(graph.length, 4);
});

test('friends search matches real display names case-insensitively and ignores accents', () => {
  assert.deepEqual(filterFriendConnections(graph, 'anNA', 'all').map(row => row.user_id), ['1']);
  assert.deepEqual(filterFriendConnections(graph, 'maria', 'friends').map(row => row.user_id), ['1']);
  assert.deepEqual(filterFriendConnections(graph, 'chen michael', 'requests').map(row => row.user_id), ['2']);
  assert.deepEqual(filterFriendConnections(graph, 'ana', 'all').map(row => row.user_id), ['3']);
  assert.deepEqual(filterFriendConnections(graph, 'anna', 'all').map(row => row.user_id), ['1']);
  assert.deepEqual(filterFriendConnections(graph, 'nobody', 'all'), []);
  assert.deepEqual(filterFriendConnections(graph, 'a'.repeat(81), 'all'), []);
});

test('friend and request tabs only filter the authorized relationship graph', () => {
  assert.deepEqual(filterFriendConnections(graph, '', 'friends').map(row => row.user_id), ['1', '4']);
  assert.deepEqual(filterFriendConnections(graph, '', 'requests').map(row => row.user_id), ['2', '3']);
  assert.deepEqual(filterFriendConnections(graph, '', 'all'), graph);
  assert.deepEqual(filterFriendConnections(graph, 'Michael', 'friends'), []);
  assert.deepEqual(filterFriendConnections(graph, 'Kamilya', 'requests'), []);
  assert.equal(graph[0].display_name, 'Anna María');
});

test('Profile places Friends & requests above long About me and profile photo settings', () => {
  const friendsStart = profile.indexOf('      <FriendsPanel key={userId} token={authToken} userId={userId}');
  const about = profile.indexOf('    <View style={styles.aboutCard}>');
  const photo = profile.indexOf('    <View style={styles.photoCard}>');
  const account = profile.indexOf('    <Pressable accessibilityRole="button" accessibilityLabel="Edit profile settings"');
  assert.ok(profile.includes('Social Connections v37.0'));
  assert.ok(friendsStart >= 0 && friendsStart < about && about < photo && photo < account);
  assert.ok(profile.includes('onMessage={onOpenDirectMessage}'));
  assert.ok(profile.includes('Share profile photo with activity members'));
  assert.ok(profile.includes('Share About me with activity members'));
  assert.ok(profile.includes('Sign out · Forget saved accounts'));
});

test('Social 37 UI has local search, requested-only lists and an opt-in blocked directory', () => {
  assert.ok(friendsPanel.includes('Social Connections v37.0'));
  assert.ok(friendsPanel.includes('filterFriendConnections(rows, friendSearch, connectionView)'));
  assert.ok(friendsPanel.includes('connectionCounts(rows)'));
  assert.ok(friendsPanel.includes('accessibilityLabel="Search my friends and requests"'));
  assert.ok(friendsPanel.includes('maxLength={80} onChangeText={setFriendSearch}'));
  assert.ok(friendsPanel.includes('accessibilityLabel="Clear friends search"'));
  assert.ok(friendsPanel.includes("['all', 'All'], ['requests', 'Requests'], ['friends', 'Friends']"));
  assert.ok(friendsPanel.includes('accessibilityState={{ selected: connectionView === view }}'));
  assert.ok(friendsPanel.includes('counts.incoming'));
  assert.ok(friendsPanel.includes('renderGroup(\'Incoming requests\', groups.incoming)'));
  assert.ok(friendsPanel.includes('renderGroup(\'Friends\', groups.friends)'));
  assert.ok(friendsPanel.includes('renderGroup(\'Sent requests\', groups.outgoing)'));
  assert.ok(friendsPanel.includes('accessibilityLabel="Toggle blocked users"'));
  assert.ok(friendsPanel.includes('accessibilityState={{ expanded: showBlocked }}'));
  assert.ok(friendsPanel.includes('showBlocked && currentList317&&blockedLoaded'));
  assert.ok(friendsPanel.includes('Unblock ${member.display_name}'));
});

test('API failures cannot masquerade as empty friends or blocked lists', () => {
  assert.ok(friendsPanel.includes('const [friendsLoadFailed, setFriendsLoadFailed] = useState(false)'));
  assert.ok(friendsPanel.includes('const [blockedLoadFailed, setBlockedLoadFailed] = useState(false)'));
  assert.ok(friendsPanel.includes('!loading && !friendsLoadFailed'));
  assert.ok(friendsPanel.includes('blockedLoaded && !blockedLoadFailed'));
  assert.ok(friendsPanel.includes('Blocked members unavailable. Refresh to retry.'));
  assert.ok(friendsPanel.includes('Friends list unavailable. Refresh to retry.'));
  assert.ok(friendsPanel.includes('generation.current !== current'));
});

test('server privacy and friend moderation remain authoritative; no new requests or permissions', () => {
  const helper = read('../friendConnections37.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!friendsPanel.includes('AsyncStorage'));
  assert.ok(friendsPanel.includes("api<unknown>('/me/friends', token)"));
  assert.ok(friendsPanel.includes("api<unknown>('/me/blocks', token)"));
  assert.ok(friendsPanel.includes("api<Friendship>('/me/friends/action', token, 'POST'"));
  assert.ok(friendsPanel.includes("api<{status: 'blocked' | 'none'}>('/me/blocks/action', token, 'POST'"));
  assert.ok(friendsPanel.includes("Alert.alert('Block this person?'"));
  assert.ok(friendsPanel.includes("Alert.alert('Remove friend?'"));
  assert.ok(launcher.includes("$expectedSocialConnectionsMarker = 'Social Connections v37.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP SOCIAL CONNECTIONS'));
});
