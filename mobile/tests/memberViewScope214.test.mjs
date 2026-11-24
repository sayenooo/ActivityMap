import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleMemberView214} from '../memberViewScope214.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../memberViewScope214.ts');
const a={scope:'A|person|token|foreground',revision:0};
const b=nextGroupSendOwner202(a,'B|person|token|foreground');
const newA=nextGroupSendOwner202(b,a.scope);
const member={user_id:'person-1',display_name:'Private group member',role:'Participant'};

test('v214 first render in group B never reveals group A member list',()=>{
 const state={revision:a.revision,value:[member]};
 assert.deepEqual(visibleMemberView214(state,a.revision,[]),[member]);
 assert.deepEqual(visibleMemberView214(state,b.revision,[]),[]);
});

test('v214 same group A after A -> B -> A is not authorized to reuse old A rows',()=>{
 const old={revision:a.revision,value:[member]};
 assert.equal(newA.scope,a.scope);
 assert.equal(currentGroupSend202(a.revision,newA),false);
 assert.deepEqual(visibleMemberView214(old,newA.revision,[]),[]);
});

test('v214 previous group member profile selection is invisible in new group',()=>{
 const selected={revision:a.revision,value:'person-1'};
 assert.equal(visibleMemberView214(selected,a.revision,null),'person-1');
 assert.equal(visibleMemberView214(selected,b.revision,null),null);
 assert.equal(visibleMemberView214(selected,newA.revision,null),null);
});

test('v214 expanded Members view never flashes on navigation to another group',()=>{
 const open={revision:a.revision,value:true};
 assert.equal(visibleMemberView214(open,b.revision,false),false);
 assert.equal(visibleMemberView214(open,newA.revision,false),false);
});

test('v214 nickname maps are immediately hidden from other groups',()=>{
 const names={revision:a.revision,value:{'person-1':'Confidential nickname'}};
 assert.equal(visibleMemberView214(names,a.revision,{} )['person-1'],'Confidential nickname');
 assert.deepEqual(visibleMemberView214(names,b.revision,{}),{});
 assert.deepEqual(visibleMemberView214(names,newA.revision,{}),{});
});

test('v214 background, account and token switches invalidate visible directory',()=>{
 for(const scope of [
   'A|person|token|background',
   'A|other-person|token|foreground',
   'A|person|new-token|foreground',
 ]){
   const changed=nextGroupSendOwner202(a,scope);
   assert.notEqual(changed.revision,a.revision);
   assert.deepEqual(visibleMemberView214({revision:a.revision,value:[member]},
     changed.revision,[]),[]);
 }
});

test('v214 unchanged scope retains only the currently verified directory',()=>{
 assert.strictEqual(nextGroupSendOwner202(a,a.scope),a);
 assert.deepEqual(visibleMemberView214({revision:a.revision,value:[member]},a.revision,[]),[member]);
});

test('v214 group directory, selected profile and open-state are masked during render',()=>{
 const setup=group.slice(group.indexOf('const memberScope214=['),
   group.indexOf('const [searchQuery, setSearchQuery]'));
 for(const token of [
   "activityId??'',userId??'',authToken??'',",
   "isForeground?'foreground':'background',",
   'memberOwner214.current=nextGroupSendOwner202(memberOwner214.current,memberScope214);',
   'const membersOpen=visibleMemberView214(',
   'const members=visibleMemberView214(',
   'const selectedMemberId=visibleMemberView214(',
   'revision:memberOwner214.current.revision,value,',
   'setMembersOpen(false);setMembers([]);',
   'setSelectedMemberId(null);setProfileFromMessage(false);',
   '++membersRequest.current;',
 ])assert.ok(setup.includes(token),token);
});

test('v214 member profile remains sourced from authorized directory, never sender text',()=>{
 assert.ok(group.includes('verifiedMemberFromDirectory(members, selectedMemberId)'));
 assert.ok(group.includes('filterActivityPeople68(members,memberQuery68,memberRole68)'));
 assert.ok(group.includes('<MemberProfileCard member={selectedMember}'));
 assert.ok(group.includes('const result = await onLoadMembers()'));
 assert.ok(!helper.includes('sender_name'));
});

test('v214 initial directory fetch is bound to group scope and checked after await',()=>{
 const flow=group.slice(group.indexOf('async function openMembers('),
   group.indexOf('// v67: open the same verified Members'));
 for(const token of [
   'memberOwner214.current.scope!==memberScope214',
   'const startedRevision214=memberOwner214.current.revision;',
   'const generation = ++membersRequest.current;',
   'membersRequest.current === generation&&',
   'currentGroupSend202(startedRevision214,memberOwner214.current)',
   "setMembersError('Unable to load members. Try again later.');",
 ])assert.ok(flow.includes(token),token);
 assert.ok(flow.indexOf('currentGroupSend202(startedRevision214,memberOwner214.current)')>
   flow.indexOf('const result = await onLoadMembers();'));
});

test('v214 stale error/finally from old directory cannot clear new group loading state',()=>{
 const flow=group.slice(group.indexOf('async function openMembers('),
   group.indexOf('// v67: open the same verified Members'));
 assert.equal((flow.match(/currentGroupSend202\(startedRevision214,memberOwner214.current\)/g)||[]).length,3);
 assert.ok(flow.includes('setMembersLoading(false);'));
 assert.ok(flow.includes('setMembers([]);'));
});

test('v214 names refresh restarts on group, account and foreground changes',()=>{
 const effect=group.slice(group.indexOf('const [currentNamesState214,'),
   group.indexOf('const getSenderName ='));
 assert.ok(effect.includes('const currentNames=visibleMemberView214('));
 assert.ok(effect.includes('const startedRevision214=memberOwner214.current.revision;'));
 assert.ok(effect.includes('if (!active||'));
 assert.ok(effect.includes('!currentGroupSend202(startedRevision214,memberOwner214.current))return;'));
 assert.ok(effect.includes('setCurrentNamesState214({revision:startedRevision214,value:names});'));
 assert.ok(effect.includes('setInterval(() => { void refreshNames(); }, 20_000)'));
 assert.ok(effect.includes('[activityId,userId,authToken,isForeground,chat.closes_at]'));
});

test('v214 a late group A nickname request cannot overwrite current B label',()=>{
 const changed=nextGroupSendOwner202(a,'B|person|token|foreground');
 assert.equal(currentGroupSend202(a.revision,changed),false);
 const currentNames={revision:b.revision,value:{'person-1':'B actual nickname'}};
 assert.equal(visibleMemberView214(currentNames,b.revision,{})['person-1'],'B actual nickname');
 assert.deepEqual(visibleMemberView214({revision:a.revision,value:{'person-1':'A label'}},
   b.revision,{}),{});
});

test('v214 current message retains trusted sender-name fallback until members load',()=>{
 assert.ok(group.includes(
   "currentNames[message.sender_id] || message.sender_name?.trim() || 'Participant'"));
 assert.ok(group.includes('getSenderName(item)'));
 assert.ok(group.includes('accessibilityLabel={\x60View member profile:'));
});

test('v214 unmount expires late directory and nickname completions',()=>{
 assert.ok(group.includes('useEffect(()=>()=>{memberOwner214.current={'));
 assert.ok(group.includes('revision:memberOwner214.current.revision+1,'));
 const unmounted={...a,revision:a.revision+1};
 assert.equal(currentGroupSend202(a.revision,unmounted),false);
});

test('v214 helper has no APIs, storage, identity guesses or mutable caches',()=>{
 for(const forbidden of ['fetch(','api(','AsyncStorage','SecureStore','sender_name','setInterval('])
   assert.ok(!helper.includes(forbidden),forbidden);
});

test('v214 TS source files parse with zero syntactic diagnostics',()=>{
 for(const [name,code,kind] of [
   ['memberViewScope214.ts',helper,ts.ScriptKind.TS],
   ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>
     ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
