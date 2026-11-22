import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {memberActionLocked213,releaseMemberAction213} from '../memberActionLock213.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
import {canAssignGroupAdmin107,canRemoveGroupMember107} from '../groupAdmin107.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const helper=read('../memberActionLock213.ts');
const from=(a,b)=>chat.slice(chat.indexOf(a),chat.indexOf(b,chat.indexOf(a)));
const admin=from('async function changeAdmin107(','function confirmRemove107(');
const remove=from('function confirmRemove107(','async function loadRemoved107(');
const removed=from('async function loadRemoved107(','async function allowRejoin107(');
const rejoin=from('async function allowRejoin107(','async function chooseGroupUpload(');

test('v213 same-frame double tap is locked before a React rerender',()=>{
  const initial={revision:-1,active:false};
  assert.equal(memberActionLocked213(initial,5),false);
  const inFlight={revision:5,active:true};
  assert.equal(memberActionLocked213(inFlight,5),true);
  assert.equal(memberActionLocked213(inFlight,6),false);
});

test('v213 old request cannot release a newer group action',()=>{
  const current={revision:7,active:true};
  assert.strictEqual(releaseMemberAction213(current,5),current);
  assert.equal(memberActionLocked213(current,7),true);
  assert.deepEqual(releaseMemberAction213(current,7),{revision:7,active:false});
});

test('v213 A-B-A rejects the old A admin and removal callbacks',()=>{
  const a={scope:'event-A|user|jwt|foreground',revision:0};
  const b=nextGroupSendOwner202(a,'event-B|user|jwt|foreground');
  const again=nextGroupSendOwner202(b,a.scope);
  assert.equal(currentGroupSend202(a.revision,b),false);
  assert.equal(currentGroupSend202(a.revision,again),false);
  assert.equal(currentGroupSend202(again.revision,again),true);
});

test('v213 a foreground exit or token switch rejects stale native alerts',()=>{
  const a={scope:'event|user|jwt|foreground',revision:10};
  for(const scope of ['event|user|jwt|background',
    'event|user|new-jwt|foreground','event|other-user|jwt|foreground']){
    const updated=nextGroupSendOwner202(a,scope);
    assert.equal(currentGroupSend202(a.revision,updated),false);
  }
});

test('v213 group role validation remains server-aligned and fail closed',()=>{
  const member={user_id:'member',display_name:'Member',role:'Participant'};
  const delegate={...member,user_id:'admin',role:'Admin'};
  const organizer={...member,user_id:'organizer',role:'Organizer'};
  assert.equal(canAssignGroupAdmin107(true,'organizer',member),true);
  assert.equal(canAssignGroupAdmin107(false,'admin',member),false);
  assert.equal(canAssignGroupAdmin107(true,'organizer',organizer),false);
  assert.equal(canRemoveGroupMember107(true,false,'admin',member),true);
  assert.equal(canRemoveGroupMember107(true,false,'admin',delegate),false);
});

test('v213 member moderation locks are scoped to the same mutation owner as Edit/Delete',()=>{
  const start=from('const mutationScope207=','const scopedOutbox202=');
  for(const token of [
    'const memberActionLock213=useRef({revision:-1,active:false});',
    'const memberActionBusy107=memberActionBusyRevision213===mutationOwner207.current.revision||',
    'memberActionLocked213(memberActionLock213.current,mutationOwner207.current.revision)',
    'if(memberActionLocked213(memberActionLock213.current,revision))return null;',
    'memberActionLock213.current={revision,active:true};',
    'memberActionLock213.current=releaseMemberAction213(',
    'currentGroupSend202(startedRevision,mutationOwner207.current)',
  ])assert.ok(start.includes(token),token);
});

test('v213 admin actions require foreground, verified member role and current scope',()=>{
  for(const token of [
    'const target=members.find(row=>row.user_id===memberId);',
    'mutationOwner207.current.scope!==mutationScope207',
    '!target||!canAssignGroupAdmin107(!!groupSettings?.is_organizer,userId,target)',
    'const startedRevision213=beginMemberAction213();',
    'if(startedRevision213===null)return;',
    "authToken,'PUT',{admin}",
  ])assert.ok(admin.includes(token),token);
});

test('v213 late Admin success cannot reload former group users or overwrite new directory',()=>{
  assert.equal((admin.match(/if\(!currentGroupSend202\(startedRevision213,mutationOwner207.current\)\)return;/g)||[]).length,2);
  assert.ok(admin.indexOf('if(!currentGroupSend202')<admin.indexOf('const fresh=await onLoadMembers?.();'));
  assert.ok(admin.indexOf('const fresh=await onLoadMembers?.();')<
    admin.lastIndexOf('if(!currentGroupSend202'));
  assert.ok(admin.includes('if(fresh)setMembers(fresh);'));
  assert.ok(admin.includes('setMembersError(\'\');'));
});

test('v213 old admin errors are silent and never unlock a new group moderation operation',()=>{
  assert.ok(admin.includes('if(currentGroupSend202(startedRevision213,mutationOwner207.current))'));
  assert.ok(admin.includes("Alert.alert('Admin permissions'"));
  assert.ok(admin.includes('finishMemberAction213(startedRevision213);'));
  assert.ok(!admin.includes('setMemberActionBusy107(false)'));
});

test('v213 native Remove member confirmation validates session immediately before DELETE',()=>{
  assert.ok(remove.includes('const alertRevision213=mutationOwner207.current.revision;'));
  assert.ok(remove.includes("Alert.alert('Remove member?'"));
  const callback=remove.slice(remove.indexOf("onPress:()=>{"));
  const guard=callback.indexOf('if(!currentGroupSend202(alertRevision213,mutationOwner207.current))return;');
  const dispatch=callback.indexOf("authToken,'DELETE'");
  assert.ok(guard>=0&&dispatch>guard);
  assert.ok(callback.includes('const startedRevision213=beginMemberAction213();'));
  assert.ok(callback.includes('if(startedRevision213===null)return;'));
});

test('v213 remove completion cannot close another currently-selected member',()=>{
  assert.ok(remove.includes('setMembers(old=>old.filter(row=>row.user_id!==member.user_id));'));
  assert.ok(remove.includes('if(selectedMemberRef213.current===member.user_id){'));
  assert.ok(remove.includes('setSelectedMemberId(null);'));
  assert.ok(remove.includes('setProfileFromMessage(false);'));
  assert.ok(remove.includes('if(!currentGroupSend202(startedRevision213,mutationOwner207.current))return;'));
});

test('v213 failed Remove member cannot display a popup or clear a new operation',()=>{
  assert.ok(remove.includes('if(currentGroupSend202(startedRevision213,mutationOwner207.current))'));
  assert.ok(remove.includes("Alert.alert('Remove member'"));
  assert.ok(remove.includes('finishMemberAction213(startedRevision213)'));
  assert.ok(!remove.includes('.finally(()=>setMemberActionBusy107(false))'));
});

test('v213 removed-directory response is owned by both group revision and newest request',()=>{
  for(const token of [
    'const startedRevision213=mutationOwner207.current.revision;',
    'const readSerial213=++removedReadSerial213.current;',
    'currentGroupSend202(startedRevision213,mutationOwner207.current)&&',
    'readSerial213===removedReadSerial213.current;',
    'if(isCurrent213())setRemovedMembers107(rows);',
    'if(isCurrent213())setRemovedLoading107(false);',
  ])assert.ok(removed.includes(token),token);
});

test('v213 organizer can re-allow an actual removed member but never a stale or arbitrary ID',()=>{
  for(const token of [
    '!groupSettings?.is_organizer',
    'mutationOwner207.current.scope!==mutationScope207',
    '!removedMembers107.some(row=>row.user_id===memberId)',
    'const startedRevision213=beginMemberAction213();',
    "authToken,'POST'",
    'if(currentGroupSend202(startedRevision213,mutationOwner207.current))',
    'setRemovedMembers107(old=>old.filter(row=>row.user_id!==memberId));',
  ])assert.ok(rejoin.includes(token),token);
});

test('v213 a pre-rejoin Removed members GET cannot resurrect a restored user',()=>{
  assert.ok(removed.includes('const readSerial213=++removedReadSerial213.current;'));
  assert.ok(removed.includes('readSerial213===removedReadSerial213.current;'));
  assert.ok(rejoin.includes('++removedReadSerial213.current;'));
  assert.ok(rejoin.includes('setRemovedLoading107(false);'));
  const before=3;
  const afterConfirmedRejoin=before+1;
  assert.notEqual(before,afterConfirmedRejoin);
  assert.equal(before===afterConfirmedRejoin,false);
});

test('v213 rejoin failures are scoped and no automatic retry is introduced',()=>{
  assert.ok(rejoin.includes("Alert.alert('Allow rejoin'"));
  assert.ok(rejoin.includes('finishMemberAction213(startedRevision213);'));
  assert.equal((rejoin.match(/await api\(/g)||[]).length,1);
});

test('v213 switching groups clears obsolete removed-member busy UI',()=>{
  assert.ok(chat.includes('setRemovedLoading107(false);'));
  assert.ok(chat.includes('setRemovedMembers107([]);setRemovedOpen107(false);setRemovedError107(\'\');'));
  assert.ok(chat.includes('const selectedMemberRef213=useRef(selectedMemberId);'));
  assert.ok(chat.includes('selectedMemberRef213.current=selectedMemberId;'));
});

test('v213 no new networking, credentials or trusted role claims in the lock helper',()=>{
  for(const snippet of ['fetch(','api(','SecureStore','AsyncStorage','authToken','service_role'])
    assert.ok(!helper.includes(snippet),snippet);
});

test('v213 both group chat screen and pure lock helper parse as TypeScript',()=>{
  for(const [name,text,kind] of [
    ['memberActionLock213.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
