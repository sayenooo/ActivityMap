import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const card=read('../MemberProfileCard.tsx');
const profile=read('../ProfilePanel.tsx');
const friends=read('../FriendsPanel.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const backend=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_friend_connections.sql');

test('friends and requests are accessible inside Profile without a new app tab',()=>{
 assert.ok(profile.includes('<FriendsPanel key={userId} token={authToken} userId={userId}') && profile.includes('onMessage={onOpenDirectMessage}'));
 assert.ok(friends.includes('Friends & requests'));
 assert.ok(friends.includes('Incoming requests'));
 assert.ok(friends.includes('Sent requests'));
 assert.ok(friends.includes('Refresh friends and requests'));
 assert.ok(friends.includes("api<unknown>('/me/friends', token)"));
 assert.ok(friends.includes("result.filter(isFriendEntry)"));
 assert.ok(friends.includes("api<Friendship>('/me/friends/action', token, 'POST'"));
 assert.ok(friends.includes("Alert.alert('Remove friend?'"));
 assert.ok(!friends.includes('AsyncStorage'));
});

test('a chat member must come from verified group directory before friend status loads',()=>{
 assert.ok(chat.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(chat.includes('const verifiedId=membersOpen?selectedMember?.user_id:null;'));
 assert.ok(chat.includes('verifiedId!==userId&&friendStatusLoader.current'));
 assert.ok(chat.includes('friendStatusLoader.current(verifiedId)'));
 assert.ok(chat.includes('if(isCurrentRead219())'));
 assert.ok(chat.includes('profileStatusFresh219(readTicket219,friendStatusReadEpoch219.current)'));
 assert.ok(chat.includes('friendship={friendForId === selectedMember.user_id ? friendship : null}'));
 assert.ok(card.includes("friendActions(friendship.status).map(action"));
 assert.ok(card.includes("!isSelf && onFriendAction"));
 assert.ok(card.includes('friendStatusCopy(friendship.status)'));
});

test('both chat entry points send authenticated API commands scoped to activity',()=>{
 assert.ok(app.includes("onLoadFriendStatus={memberId => api<Friendship>("));
 assert.ok(joined.includes("onLoadFriendStatus={memberId => request<Friendship>("));
 assert.ok(app.includes("activity_id: selected.id"));
 assert.ok(joined.includes("activity_id: activity.id"));
 assert.ok(app.includes("'/me/friends/action', token, 'POST'"));
 assert.ok(joined.includes("'/me/friends/action', token, 'POST'"));
 assert.ok(!card.includes('member.email'));
 assert.ok(!card.includes('member.phone'));
});

test('database denies direct friend graph reads and anonymous requests',()=>{
 assert.ok(sql.includes('alter table public.friend_connections enable row level security;'));
 assert.ok(sql.includes('revoke all on public.friend_connections from public, anon, authenticated'));
 assert.ok(sql.includes('grant execute on function public.friend_command(text,uuid,uuid) to authenticated'));
 assert.ok(sql.includes('grant execute on function public.friend_overview() to authenticated'));
 assert.ok(sql.includes("private.chat_readable(p_activity_id)"));
 assert.ok(sql.includes('p.left_at is null'));
 assert.ok(sql.includes("v_existing.requester_id=v_actor"));
 assert.ok(sql.includes("v_existing.requester_id<>v_actor"));
 assert.ok(sql.includes("interval '24 hours'"));
 assert.ok(sql.includes('where user_low=least(v_actor,p_peer) and user_high=greatest(v_actor,p_peer)'));
 assert.ok(!sql.includes('raw_user_meta_data->>\'email\''));
});

test('API does not expose arbitrary profile fields, target ID is validated',()=>{
 assert.ok(backend.includes("@app.get('/api/v1/me/friends')"));
 assert.ok(backend.includes("@app.get('/api/v1/me/friends/{peer_id}')"));
 assert.ok(backend.includes("@app.post('/api/v1/me/friends/action')"));
 assert.ok(backend.includes("rpc('friend_command'"));
 assert.ok(backend.includes("rpc('friend_status'"));
 assert.ok(backend.includes("rpc('friend_overview'"));
 assert.ok(backend.includes("return {'status': result['status']}"));
 assert.ok(backend.includes("'user_id': row['user_id']"));
 assert.ok(!backend.includes("@app.get('/api/v1/users/search')"));
});

test('async relationship results cannot leak into another member card',()=>{
 assert.ok(chat.includes('const friendForId=currentProfile219.friendForId;'));
 assert.ok(chat.includes('friendTargetRef.current === verifiedId'));
 assert.ok(chat.includes('friendForId === selectedMember.user_id ? friendship : null'));
 assert.ok(chat.includes('friendship:null,friendForId:null,friendLoading:shouldLoad'));
});
