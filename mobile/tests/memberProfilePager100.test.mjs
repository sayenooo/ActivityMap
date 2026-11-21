import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {memberProfilePager100} from '../memberProfilePager100.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const model=read('../memberProfilePager100.ts');
const screen=read('../ChatScreen.tsx');
const member=(user_id,display_name,role='Participant',extra={})=>
 ({user_id,display_name,role,...extra});
const rows=[
 member('organizer','Organizer Jane','Organizer'),
 member('member-a','Alice'),
 member('member-b','Bob'),
 member('member-c','Caroline'),
];
const empty={position:0,total:0,previousId:null,nextId:null};

test('v100 first verified profile has only a next action',()=>{
 assert.deepEqual(memberProfilePager100(rows,'organizer'),{
  position:1,total:4,previousId:null,nextId:'member-a',
 });
});
test('v100 middle profile has adjacent previous and next actions',()=>{
 assert.deepEqual(memberProfilePager100(rows,'member-b'),{
  position:3,total:4,previousId:'member-a',nextId:'member-c',
 });
});
test('v100 last profile has previous but no wrapping',()=>{
 assert.deepEqual(memberProfilePager100(rows,'member-c'),{
  position:4,total:4,previousId:'member-b',nextId:null,
 });
});
test('v100 one known participant has no fabricated neighbors',()=>{
 assert.deepEqual(memberProfilePager100(rows.slice(0,1),'organizer'),{
  position:1,total:1,previousId:null,nextId:null,
 });
});
test('v100 empty directory contains no navigation targets',()=>{
 assert.deepEqual(memberProfilePager100([],'member-a'),empty);
});
test('v100 unknown selected identity gets no targets',()=>{
 assert.deepEqual(memberProfilePager100(rows,'unknown-member'),empty);
});
test('v100 malformed selected ids all fail closed',()=>{
 for(const id of ['',null,undefined,42,{},'   '])
  assert.deepEqual(memberProfilePager100(rows,id),empty);
});
test('v100 missing or malformed directory fails closed',()=>{
 for(const data of [null,undefined,{},'member-a',23])
  assert.deepEqual(memberProfilePager100(data,'member-a'),empty);
});
test('v107 verified group admin can be navigated, unknown roles cannot',()=>{
 const data=[member('admin','Group Admin','Admin'),member('real','Mia'),
  member('fake','Secret','Superuser')];
 assert.deepEqual(memberProfilePager100(data,'admin'),{
  position:1,total:2,previousId:null,nextId:'real',
 });
 assert.deepEqual(memberProfilePager100(data,'fake'),empty);
});
test('v100 blank names do not get preview routes',()=>{
 assert.deepEqual(memberProfilePager100([
  member('blank','    '),member('good','Alex')],'good'),{
  position:1,total:1,previousId:null,nextId:null,
 });
});
test('v100 duplicate members appear only once',()=>{
 const data=[member('a','Alice'),member('a','Impersonator'),
  member('b','Bob')];
 assert.deepEqual(memberProfilePager100(data,'a'),{
  position:1,total:2,previousId:null,nextId:'b',
 });
 assert.deepEqual(memberProfilePager100(data,'b'),{
  position:2,total:2,previousId:'a',nextId:null,
 });
});
test('v100 malformed member ids cannot become navigation targets',()=>{
 const data=[member('','Blank'),member(null,'Broken'),
  member('real','Real')];
 assert.equal(memberProfilePager100(data,'real').total,1);
});
test('v100 authorized directory stays capped at 100',()=>{
 const data=Array.from({length:105},(_,i)=>member('person-'+i,'User '+i));
 const p=memberProfilePager100(data,'person-99');
 assert.equal(p.total,100);
 assert.equal(p.nextId,null);
 assert.deepEqual(memberProfilePager100(data,'person-100'),empty);
});
test('v100 pager keeps verified input order without guessing ranking',()=>{
 const data=[member('z','Zed'),member('a','Alice'),member('b','Bob')];
 assert.equal(memberProfilePager100(data,'a').previousId,'z');
 assert.equal(memberProfilePager100(data,'a').nextId,'b');
});
test('v100 filtered subset never exposes excluded members',()=>{
 const data=[rows[0],rows[3]];
 assert.equal(memberProfilePager100(data,'organizer').nextId,'member-c');
 assert.deepEqual(memberProfilePager100(data,'member-b'),empty);
});
test('v100 immutable helper does not change member rows',()=>{
 const before=JSON.stringify(rows);
 memberProfilePager100(rows,'member-b');
 assert.equal(JSON.stringify(rows),before);
});
test('v100 helper has no network, storage, or sender guessing',()=>{
 for(const bad of ['fetch(', 'api(', 'axios',
  'SecureStore','AsyncStorage','/members','/messages',
  'sender_name','capacity','setInterval('])
  assert.ok(!model.includes(bad),bad);
});
test('v100 only filtered verified directory rows drive pager',()=>{
 assert.ok(screen.includes('memberProfilePager100(filteredMembers68,selectedMemberId)'));
 assert.ok(screen.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(screen.includes('const result = await onLoadMembers()'));
});
test('v100 pager only shows for verified list-opened profiles',()=>{
 assert.ok(screen.includes('!membersLoading && !membersError && selectedMember && !profileFromMessage &&'));
 assert.ok(screen.includes('memberPager100.position>0 && memberPager100.total>1'));
 assert.ok(screen.includes('{memberPager100.position} of {memberPager100.total}'));
});
test('v100 previous and next actions are bounded',()=>{
 for(const label of ['Previous verified member','Next verified member'])
  assert.ok(screen.includes('accessibilityLabel="'+label+'"'));
 assert.ok(screen.includes('disabled={!memberPager100.previousId}'));
 assert.ok(screen.includes('disabled={!memberPager100.nextId}'));
 assert.ok(screen.includes('setSelectedMemberId(memberPager100.previousId)'));
 assert.ok(screen.includes('setSelectedMemberId(memberPager100.nextId)'));
});
test('v100 loading, failed and closed member directory cannot navigate',()=>{
 assert.ok(screen.includes('if(!membersOpen||membersLoading||membersError||!memberPager100.previousId)return;'));
 assert.ok(screen.includes('if(!membersOpen||membersLoading||membersError||!memberPager100.nextId)return;'));
});
test('v100 profile view no longer renders a second directory list below it',()=>{
 assert.ok(screen.includes('{!selectedMemberId && filteredMembers68.map(member => <Pressable'));
 assert.ok(screen.includes('{!selectedMemberId && !membersLoading && members.length === 0'));
 assert.ok(screen.includes('{!selectedMemberId && !membersLoading && !membersError && members.length > 0'));
});
test('v100 message-sender profile keeps direct Back to chat',()=>{
 assert.ok(screen.includes('if (profileFromMessage) closeMembers();'));
 assert.ok(screen.includes('else setSelectedMemberId(null);'));
 assert.ok(screen.includes('void openMembers(item.sender_id, true);'));
 assert.ok(screen.includes("backLabel={profileFromMessage ? 'Back to chat' : 'Back to members'}"));
});
test('v100 old filters, search and authenticated API stay unchanged',()=>{
 assert.ok(screen.includes('filterActivityPeople68(members,memberQuery68,memberRole68)'));
 assert.ok(screen.includes('onPress={()=>setMemberRole68(role)}'));
 assert.ok(screen.includes('maxLength={80} value={memberQuery68}'));
 assert.ok(screen.includes("setMemberQuery68('')"));
 assert.ok(screen.includes("setMemberRole68('all')"));
});
test('v100 buttons remain 44-point accessible iPhone tap targets',()=>{
 assert.ok(screen.includes('memberPagerButton100:{minHeight:44'));
 assert.ok(screen.includes('accessibilityLiveRegion="polite"'));
 assert.ok(screen.includes('memberPagerDisabled100:{opacity:0.35}'));
});
test('v100 model and current chat TSX still parse',()=>{
 for(const [name,source,kind] of [
  ['memberProfilePager100.ts',model,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
