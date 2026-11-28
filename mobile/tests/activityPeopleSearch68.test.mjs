import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterActivityPeople68} from '../activityPeopleSearch68.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const model=read('../activityPeopleSearch68.ts');
const member=(id,name,role='Participant',extras={})=>
  ({user_id:id,display_name:name,role,...extras});
const source=[
  member('a','Zoë Walker'),member('b','Émile Santos'),
  member('c','Sejong Organizer','Organizer'),
  member('d','Mina Park'),member('e','Mina Cho'),
];
const ids=(query='',role='all',rows=source)=>
  filterActivityPeople68(rows,query,role).map(v=>v.user_id);

test('v68 organizers are first, participant names sorted deterministically',()=>{
  assert.deepEqual(ids(),['c','b','e','d','a']);
});
test('v68 Organizer shows only verified organizers',()=>{
  assert.deepEqual(ids('','Organizer'),['c']);
});
test('v68 Participants excludes organizers, even when query is empty',()=>{
  assert.deepEqual(ids('','Participant'),['b','e','d','a']);
});
test('v68 matching is case and accent insensitive without leaking IDs',()=>{
  assert.deepEqual(ids('EMILE'),['b']);
  assert.deepEqual(ids('zoe'),['a']);
  assert.deepEqual(ids('hidden-user-uuid'),[],'search does not target hidden IDs');
});
test('v68 whitespace and punctuation normalize without new backend calls',()=>{
  assert.deepEqual(ids('   mina---park  '),['d']);
  assert.deepEqual(ids('  '),ids());
});
test('v68 multiword order-independent matching works on displayed name',()=>{
  assert.deepEqual(ids('walker zoe'),['a']);
  assert.deepEqual(ids('Mina'),['e','d']);
  assert.deepEqual(ids('mina','Organizer'),[]);
});
test('v68 unmatched text returns no people, no fabricated suggestions',()=>{
  assert.deepEqual(ids('no such participant'),[]);
});
test('v68 filter is immutable even when sorting names and roles',()=>{
  const before=JSON.stringify(source);
  ids();ids('mina');
  assert.equal(JSON.stringify(source),before);
});
test('v68 rejects nonexistent, invalid, or empty directory',()=>{
  assert.deepEqual(filterActivityPeople68(null,'', 'all'),[]);
  assert.deepEqual(filterActivityPeople68(undefined,'', 'all'),[]);
  assert.deepEqual(filterActivityPeople68([], 'Zoe', 'all'),[]);
  assert.deepEqual(filterActivityPeople68({}, 'Zoe', 'all'),[]);
});
test('v107 invalid role fails closed, never broadens a private result',()=>{
  assert.deepEqual(ids('','Superuser'),[]);
  assert.deepEqual(ids('',null),[]);
});
test('v68 malformed and unsupported roles cannot enter the people list',()=>{
  assert.deepEqual(ids('','all',[
    member('wrong','Secret','Superuser'),
    member('missing',' '),
    member('broken',null),
    member('good','Alex User')
  ]),['good']);
});
test('v68 sanitization strips arbitrary email, phone, and access tokens',()=>{
  const result=filterActivityPeople68([
    member('ok','  Safe Name  ','Participant',{
      email:'private@example.org',phone:'12345',access_token:'secret'
    })
  ],'', 'all');
  assert.deepEqual(result,[member('ok','Safe Name')]);
});
test('v68 duplicate IDs appear once, never twice',()=>{
  assert.deepEqual(ids('','all',[
    member('same','A A'),member('same','B B'),member('other','M M')
  ]),['same','other']);
});
test('v68 member selector never reads unverified message-sender snapshots',()=>{
  assert.ok(model.includes('verifiedMemberFromDirectory([member],member.user_id)'));
  assert.ok(!model.includes('messages'));
  assert.ok(!model.includes('sender_name'));
  assert.ok(!model.includes('friendship'));
});
test('v68 maximum 100 authorized members cannot become unbounded UI search',()=>{
  const data=Array.from({length:120},(_,i)=>member('id-'+i,'Person '+i));
  const result=filterActivityPeople68(data,'','all');
  assert.equal(result.length,100);
  assert.ok(!result.some(v=>v.user_id==='id-119'));
});
test('v68 query length is bounded to 80, not arbitrary untrusted text',()=>{
  assert.deepEqual(ids('A'.repeat(10000)),[]);
  assert.ok(model.includes("query.slice(0,80)"));
  assert.ok(screen.includes('maxLength={80} value={memberQuery68}'));
});
test('v68 Search input is separate from chat message search',()=>{
  assert.ok(screen.includes('accessibilityLabel="Search activity participants"'));
  assert.ok(screen.includes('placeholder="Find people by name…"'));
  assert.ok(screen.includes('setMemberQuery68'));
  assert.ok(screen.includes('accessibilityLabel="Search chat messages"'));
});
test('v107 has accessible All Organizer Admin Participants filter chips',()=>{
  assert.ok(screen.includes("(['all','Organizer','Admin','Participant'] as PeopleRole68[]).map(role=>"));
  assert.ok(screen.includes('accessibilityRole="tab"'));
  assert.ok(screen.includes('accessibilityState={{selected:memberRole68===role}}'));
  assert.ok(screen.includes('onPress={()=>setMemberRole68(role)}'));
  assert.ok(screen.includes('peopleFilter68:{minHeight:44'));
});
test('v68 only filtered verified directory rows are clickable',()=>{
  assert.ok(screen.includes('filteredMembers68.map(member => <Pressable'));
  assert.ok(screen.includes('setSelectedMemberId(member.user_id)'));
  assert.ok(screen.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
  assert.ok(screen.includes('const result = await onLoadMembers()'));
});
test('v68 filtered empty state offers Show all without fabricating people',()=>{
  assert.ok(screen.includes('filteredMembers68.length === 0'));
  assert.ok(screen.includes('No people match these filters.'));
  assert.ok(screen.includes('accessibilityLabel="Reset people filters"'));
  assert.ok(screen.includes("setMemberQuery68('');setMemberRole68('all');"));
});
test('v68 closing People restores default All and blanks search',()=>{
  const close=screen.slice(screen.indexOf('function closeMembers()'),
    screen.indexOf('function backFromMemberProfile()'));
  assert.ok(close.includes("setMemberQuery68('')"));
  assert.ok(close.includes("setMemberRole68('all')"));
  assert.ok(close.includes('membersRequest.current += 1'));
});
test('v68 applying filters preserves profile and chat back behavior',()=>{
  assert.ok(screen.includes('if (profileFromMessage) closeMembers();'));
  assert.ok(screen.includes('else setSelectedMemberId(null);'));
  assert.ok(screen.includes("membersOpen?'Back to chat':'Members'"));
  assert.ok(app.includes('initialMembersOpen67={chatMembersIntent67}'));
});
test('v68 loading, network-denied and empty states remain honest',()=>{
  assert.ok(screen.includes("membersLoading ? 'Loading people…'"));
  assert.ok(screen.includes('!membersLoading && !membersError && <>'));
  assert.ok(screen.includes('Unable to load members. Try again later.'));
  assert.ok(screen.includes('No active members to display.'));
  assert.ok(screen.includes('members.length === 100'));
});
test('v68 count is derived from real authorized rows, not public capacity',()=>{
  assert.ok(screen.includes('{filteredMembers68.length} of {members.length} people'));
  assert.ok(!model.includes('capacity'));
  assert.ok(!model.includes('follower'));
});
test('v68 no new API endpoint, public directory, device permissions or storage',()=>{
  for(const forbidden of ['fetch(', 'axios','/users','/people','expo-contacts',
    'SecureStore', 'AsyncStorage','expo-location','requestPermission']){
    assert.ok(!model.includes(forbidden),forbidden);
  }
  assert.ok(app.includes('onLoadMembers={() => api<ChatMember[]>(`/activities/${selected.id}/members`, token)}'));
});

test('v107 group admins appear only in the verified admin filter',()=>{
 const rows=[...source,member('admin','Alice Admin','Admin')];
 assert.deepEqual(ids('','Admin',rows),['admin']);
 assert.ok(ids('','all',rows).includes('admin'));
 assert.ok(!ids('','Participant',rows).includes('admin'));
 assert.ok(!ids('','Organizer',rows).includes('admin'));
});
