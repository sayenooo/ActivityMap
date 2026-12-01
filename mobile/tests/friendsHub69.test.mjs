import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {friendsHub69} from '../friendsHub69.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../FriendsPanel.tsx');
const profile=read('../ProfilePanel.tsx');
const model=read('../friendsHub69.ts');
const make=(id,name,status='friends',date='2026-11-18T11:00:00Z')=>({
  user_id:id,display_name:name,status,updated_at:date,
});
const rows=[
  make('r1','Maria','incoming','2026-11-18T10:00:00Z'),
  make('r2','Alex','incoming','2026-11-18T11:00:00Z'),
  make('r3','Kai','incoming','2026-11-18T09:00:00Z'),
  make('f1','Zoë'),make('f2','Alice'),make('f3','Mina'),make('f4','Chloe'),
  make('s1','Sent','outgoing'),
];

test('v69 preview shows newest verified incoming first',()=>{
  const v=friendsHub69(rows);
  assert.deepEqual(v.incoming.map(x=>x.user_id),['r2','r1']);
  assert.equal(v.incomingTotal,3);
});
test('v69 preview shows only first three accepted friends alphabetically',()=>{
  const v=friendsHub69(rows);
  assert.deepEqual(v.quickChats.map(x=>x.user_id),['f2','f4','f3']);
  assert.equal(v.friendsTotal,4);
});
test('v69 outbound requests cannot be mistaken for inbound or friends',()=>{
  const v=friendsHub69([make('sent','Outgoing','outgoing')]);
  assert.deepEqual(v.incoming,[]);
  assert.deepEqual(v.quickChats,[]);
  assert.equal(v.incomingTotal,0);
  assert.equal(v.friendsTotal,0);
});
test('v69 unverified status cannot enable a DM button',()=>{
  const v=friendsHub69([make('bad','Bad','blocked'),make('other','No','none')]);
  assert.equal(v.quickChats.length,0);
  assert.equal(v.incoming.length,0);
});
test('v69 empty or missing graph returns no guessed recommendations',()=>{
  for(const input of [null,undefined,[],{},'invalid']){
    assert.deepEqual(friendsHub69(input),
      {incoming:[],quickChats:[],incomingTotal:0,friendsTotal:0});
  }
});
test('v69 private account fields do not survive sanitized preview',()=>{
  const v=friendsHub69([{...make('id','  Mia  '),
    email:'secret@example.com',phone:'000',token:'secret',private_bio:'hello'}]);
  assert.deepEqual(v.quickChats,[make('id','Mia')]);
  assert.ok(!JSON.stringify(v).includes('secret'));
});
test('v69 invalid names never render blank quick cards',()=>{
  const v=friendsHub69([make('x',' '),make('y','\t'),make('z','OK')]);
  assert.deepEqual(v.quickChats.map(x=>x.user_id),['z']);
});
test('v69 control characters in public names are cleaned',()=>{
  const v=friendsHub69([make('x','Amy\u0000\nChen')]);
  assert.equal(v.quickChats[0].display_name,'Amy  Chen');
});
test('v69 extremely long names are limited to 80 characters',()=>{
  const v=friendsHub69([make('x','Z'.repeat(150))]);
  assert.equal(v.quickChats[0].display_name.length,80);
});
test('v69 malformed IDs never get a shortcut',()=>{
  const v=friendsHub69([make(' ','A'),make('x'.repeat(129),'B'),make('ok','C')]);
  assert.deepEqual(v.quickChats.map(x=>x.user_id),['ok']);
});
test('v69 duplicate rows cannot double-count a friendship or request',()=>{
  const v=friendsHub69([make('same','Sam','incoming'),
    make('same','Sam','incoming'),make('friend','Ann')]);
  assert.equal(v.incomingTotal,1);
  assert.equal(v.friendsTotal,1);
});
test('v69 latest authenticated row wins for duplicate identities',()=>{
  const v=friendsHub69([
    make('same','Sam','incoming','2026-11-18T10:00:00Z'),
    make('same','Sam','friends','2026-11-18T12:00:00Z'),
  ]);
  assert.equal(v.incomingTotal,0);
  assert.deepEqual(v.quickChats.map(x=>x.user_id),['same']);
});
test('v69 older row cannot restore a removed friendship',()=>{
  const v=friendsHub69([
    make('same','Sam','friends','2026-11-18T12:00:00Z'),
    make('same','Sam','outgoing','2026-11-18T10:00:00Z'),
  ]);
  assert.equal(v.friendsTotal,1);
});
test('v69 invalid date never outranks a known recent request',()=>{
  const v=friendsHub69([
    make('bad','Undated','incoming','broken'),
    make('now','Current','incoming','2026-11-18T12:00:00Z'),
  ]);
  assert.equal(v.incoming[0].user_id,'now');
});
test('v69 tie breaks are deterministic and not based on input order',()=>{
  const a=[make('z','Zoe','incoming'),make('a','Amy','incoming')];
  const b=[...a].reverse();
  assert.deepEqual(friendsHub69(a).incoming,friendsHub69(b).incoming);
});
test('v69 public display names are sorted case and accent insensitively',()=>{
  const v=friendsHub69([make('e','Émile'),make('b','Bella'),make('a','Adam')]);
  assert.deepEqual(v.quickChats.map(x=>x.user_id),['a','b','e']);
});
test('v69 input arrays and objects are not mutated',()=>{
  const frozen=rows.map(item=>Object.freeze({...item}));
  Object.freeze(frozen);
  const before=JSON.stringify(frozen);
  friendsHub69(frozen);
  assert.equal(JSON.stringify(frozen),before);
});
test('v69 total count reflects validated connections, not just preview length',()=>{
  const v=friendsHub69(rows);
  assert.equal(v.incomingTotal,3);
  assert.equal(v.friendsTotal,4);
  assert.equal(v.incoming.length,2);
  assert.equal(v.quickChats.length,3);
});
test('v69 Quick connections is visible only in All with no search and confirmed load',()=>{
  assert.ok(panel.includes("connectionView === 'all' && !friendSearch.trim() &&"));
  assert.ok(panel.includes("!loading && !friendsLoadFailed && <>"));
  assert.ok(panel.includes('friendsHub69(rows)'));
  assert.ok(panel.includes('Quick connections'));
});
test('v69 pending request actions are explicit and reuse authenticated flow',()=>{
  assert.ok(panel.includes('highlights69.incoming.map(entry =>'));
  assert.ok(panel.includes("confirmAction(entry.user_id,'accept')"));
  assert.ok(panel.includes("confirmAction(entry.user_id,'decline')"));
  assert.ok(panel.includes("api<Friendship>('/me/friends/action', token, 'POST'"));
  assert.ok(panel.includes('disabled={!!workingId}'));
});
test('v69 Message can be used only from an accepted friend preview',()=>{
  assert.ok(panel.includes('highlights69.quickChats.map(entry =>'));
  assert.ok(panel.includes("onMessage({user_id:entry.user_id,display_name:entry.display_name})"));
  assert.ok(panel.includes('onPress={()=>openMessage317(entry.user_id)}'));
  assert.ok(panel.includes("allowed317(peerId,'remove',renderGeneration317)"));
  assert.ok(panel.includes('currentList317&&!loading && !friendsLoadFailed'));
  assert.ok(model.includes("item.status==='friends'"));
  assert.ok(panel.includes('disabled={!!workingId}'));
});
test('v69 See all buttons open existing Requests or Friends tabs',()=>{
  assert.ok(panel.includes("onPress={()=>setConnectionView('requests')}"));
  assert.ok(panel.includes("onPress={()=>setConnectionView('friends')}"));
  assert.ok(panel.includes('Review all {highlights69.incomingTotal} requests'));
  assert.ok(panel.includes('View all {highlights69.friendsTotal} friends'));
});
test('v69 card action targets are at least 44 pixels tall on iPhone mini',()=>{
  assert.ok(panel.includes('quickHubAction69:{minHeight:44'));
  assert.ok(panel.includes('quickHubMore69:{minHeight:44'));
  assert.ok(panel.includes('quickHubChatName69:{flex:1,minWidth:0}'));
});
test('v69 all existing search requests and blocked-user controls remain',()=>{
  assert.ok(panel.includes('filterFriendConnections(rows, friendSearch, connectionView)'));
  assert.ok(panel.includes('renderGroup(\'Incoming requests\', groups.incoming)'));
  assert.ok(panel.includes('renderGroup(\'Friends\', groups.friends)'));
  assert.ok(panel.includes('renderGroup(\'Sent requests\', groups.outgoing)'));
  assert.ok(panel.includes('accessibilityLabel="Toggle blocked users"'));
  assert.ok(panel.includes('accessibilityLabel="Search my friends and requests"'));
});
test('v69 Friends Hub belongs inside the account-scoped Profile',()=>{
  assert.ok(profile.includes('<FriendsPanel key={userId} token={authToken} userId={userId}'));
  assert.ok(profile.includes('onMessage={onOpenDirectMessage}'));
  assert.ok(panel.includes("api<unknown>('/me/friends', token)"));
  assert.ok(panel.includes('generation.current !== current'));
});
test('v69 no new contacts, permission, network, subscription or backend route',()=>{
  for(const forbidden of ['fetch(', 'axios', 'expo-contacts','expo-location',
    'AsyncStorage','SecureStore','setInterval','/people/search',
    'global-user-search','friend-score']){
    assert.ok(!model.includes(forbidden),forbidden);
  }
});
