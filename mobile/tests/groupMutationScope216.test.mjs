import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupMutationLocked216,releaseGroupMutation216,visibleGroupEdit216}
  from '../groupMutationScope216.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../groupMutationScope216.ts');
const setup=screen.slice(screen.indexOf('const editScope216='),
  screen.indexOf('const canEditOwnText='));
const edit=screen.slice(screen.indexOf('async function saveGroupEdit()'),
  screen.indexOf('function confirmGroupDelete('));
const del=screen.slice(screen.indexOf('function confirmGroupDelete('),
  screen.indexOf('// Scope every composer panel',screen.indexOf('function confirmGroupDelete(')));

test('v216 first edit operation may start',()=>{
  assert.equal(groupMutationLocked216({revision:-1,action:null,messageId:null},0),false);
});
test('v216 two same-frame Edit taps never dispatch twice',()=>{
  assert.equal(groupMutationLocked216({revision:3,action:'edit',messageId:'m1'},3),true);
});
test('v216 Delete cannot overlap an in-flight Edit',()=>{
  assert.equal(groupMutationLocked216({revision:3,action:'edit',messageId:'m1'},3),true);
});
test('v216 duplicate native Delete confirmation cannot dispatch twice',()=>{
  assert.equal(groupMutationLocked216({revision:3,action:'delete',messageId:'m1'},3),true);
});
test('v216 old A operation does not block B or new A',()=>{
  const stale={revision:2,action:'edit',messageId:'old'};
  assert.equal(groupMutationLocked216(stale,3),false);
  assert.equal(groupMutationLocked216(stale,4),false);
});
test('v216 stale edit cannot unlock current Delete',()=>{
  const pending={revision:4,action:'delete',messageId:'m2'};
  assert.strictEqual(releaseGroupMutation216(pending,2,'edit','m1'),pending);
});
test('v216 same revision but wrong action or message never unlocks',()=>{
  const pending={revision:4,action:'delete',messageId:'m2'};
  assert.strictEqual(releaseGroupMutation216(pending,4,'edit','m2'),pending);
  assert.strictEqual(releaseGroupMutation216(pending,4,'delete','m1'),pending);
});
test('v216 exact lock owner releases action once',()=>{
  assert.deepEqual(releaseGroupMutation216(
    {revision:4,action:'delete',messageId:'m2'},4,'delete','m2'),
    {revision:4,action:null,messageId:null});
});
test('v216 old editing text never flashes in the next group',()=>{
  const a={revision:1,value:'Private edited text'};
  assert.equal(visibleGroupEdit216(a,1,''),'Private edited text');
  assert.equal(visibleGroupEdit216(a,2,''),'');
});
test('v216 A-B-A has independent edit revisions',()=>{
  const a={scope:'A|user|token',revision:0};
  const b=nextGroupSendOwner202(a,'B|user|token');
  const newA=nextGroupSendOwner202(b,a.scope);
  assert.equal(currentGroupSend202(a.revision,newA),false);
  assert.equal(visibleGroupEdit216({revision:0,value:'A text'},newA.revision,''),'');
});
test('v216 foreground change unlocks old edit without deleting its draft',()=>{
  const sendOwner={scope:'A|user|token',revision:4};
  assert.strictEqual(nextGroupSendOwner202(sendOwner,sendOwner.scope),sendOwner);
  assert.equal(visibleGroupEdit216({revision:4,value:'draft'},4,''),'draft');
  assert.equal(groupMutationLocked216({revision:3,action:'edit',messageId:'m'},4),false);
});
test('v216 group composer state is masked before effects, not only cleared later',()=>{
  assert.ok(setup.includes('const editScope216=sendOwner202.current.revision'));
  assert.ok(setup.includes('const editingMessage=visibleGroupEdit216'));
  assert.ok(setup.includes('const editingText=visibleGroupEdit216'));
  assert.ok(setup.includes('const editBusy=groupMutationBusyRevision216===mutationOwner207.current.revision'));
  assert.ok(setup.includes('const mutationStatus216=useRef(chat.status)'));
});
test('v216 Edit owns the lock synchronously before PATCH',()=>{
  assert.ok(edit.includes("if(!beginGroupMutation216('edit',targetId207,startedRevision207))return;"));
  assert.ok(edit.indexOf('if(!beginGroupMutation216(')<edit.indexOf('await onEditMessage(targetId207,text)'));
  assert.ok(edit.includes("finishGroupMutation216(startedRevision207,'edit',targetId207)"));
});
test('v216 Delete checks session and current ACTIVE status after native confirmation',()=>{
  assert.ok(del.includes('if(!currentGroupSend202(startedRevision207,mutationOwner207.current))return;'));
  assert.ok(del.includes("!beginGroupMutation216('delete',message.id,startedRevision207)"));
  assert.ok(setup.includes("mutationStatus216.current!=='ACTIVE'"));
  assert.ok(del.indexOf("!beginGroupMutation216('delete'")<del.indexOf('void onDeleteMessage(message.id)'));
});
test('v216 old successes and errors do not dismiss a different group',()=>{
  assert.ok(edit.includes('currentGroupSend202(startedRevision207,mutationOwner207.current)'));
  assert.ok(del.includes('currentGroupSend202(startedRevision207,mutationOwner207.current)'));
  assert.ok(del.includes("finishGroupMutation216(startedRevision207,'delete',message.id)"));
});
test('v216 no new API, local persistence or permissions in pure helper',()=>{
  for(const bad of ['fetch(','api(','AsyncStorage','SecureStore','service_role','setTimeout('])
    assert.ok(!helper.includes(bad),bad);
});
test('v216 group TSX and pure helper parse without diagnostics',()=>{
  for(const [name,source,kind] of [
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
    ['groupMutationScope216.ts',helper,ts.ScriptKind.TS],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
