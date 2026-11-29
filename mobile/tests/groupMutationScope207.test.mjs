import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const owner=(scope,revision=0)=>({scope,revision});
const edit=screen.slice(screen.indexOf('async function saveGroupEdit()'),
  screen.indexOf('const [mediaPanel, setMediaPanel]'));
const editBody=edit.slice(0,edit.indexOf('function confirmGroupDelete('));
const deleteBody=edit.slice(edit.indexOf('function confirmGroupDelete('));

test('v207 A to B switch rejects success from old edit',()=>{
  const a=owner('A|person|session');
  const b=nextGroupSendOwner202(a,'B|person|session');
  assert.equal(currentGroupSend202(a.revision,b),false);
  assert.equal(currentGroupSend202(b.revision,b),true);
});

test('v207 even A to B to A cannot resurrect old edit and delete callbacks',()=>{
  const a=owner('A|person|session');
  const b=nextGroupSendOwner202(a,'B|person|session');
  const back=nextGroupSendOwner202(b,a.scope);
  assert.equal(back.scope,a.scope);
  assert.equal(back.revision,2);
  assert.equal(currentGroupSend202(a.revision,back),false);
  assert.equal(currentGroupSend202(back.revision,back),true);
});

test('v207 edit success closes only its own message and current session',()=>{
  for(const required of [
    'const startedRevision207=mutationOwner207.current.revision;',
    'const targetId207=editingMessage.id;',
    'await onEditMessage(targetId207,text);',
    'if(!currentGroupSend202(startedRevision207,mutationOwner207.current)||',
    'setEditingMessage(current=>current?.id===targetId207?null:current);',
    "setEditingText('');",
    'setActionMessage(current=>current?.id===targetId207?null:current);',
  ] )assert.ok(editBody.includes(required),required);
  assert.match(editBody,/if\(!currentGroupSend202\(startedRevision207,mutationOwner207\.current\)\|\|\s*!currentGroupSend202\(replyRevision217,sendOwner202\.current\)\)return;/);
  assert.ok(editBody.includes("if(ack288==='conflict')"));
  assert.ok(editBody.includes('if(editTypingEpoch288.current!==submittedTypingEpoch288)'));
});

test('v207 edit error and busy cleanup cannot affect a different group',()=>{
  assert.ok(editBody.includes('if(currentGroupSend202(startedRevision207,mutationOwner207.current))'));
  assert.ok(editBody.includes("Alert.alert('Edit message'"));
  assert.ok(editBody.includes("finishGroupMutation216(startedRevision207,'edit',targetId207);"));
  assert.ok(!editBody.includes('setEditingMessage(null);setEditingText(\'\');setActionMessage(null);'));
});

test('v207 delete confirmation from an old group cannot dispatch a request',()=>{
  assert.ok(deleteBody.includes('const startedRevision207=mutationOwner207.current.revision;'));
  const start=deleteBody.indexOf("onPress:()=>{");
  assert.ok(start>=0);
  const handler=deleteBody.slice(start);
  const gate=handler.indexOf('if(!currentGroupSend202(startedRevision207,mutationOwner207.current))return;');
  const lock=handler.indexOf("!beginGroupMutation216('delete',message.id,startedRevision207))return;");
  const dispatch=handler.indexOf('void onDeleteMessage(message.id)');
  assert.ok(gate>=0&&lock>gate&&dispatch>lock);
  assert.ok(handler.slice(gate,dispatch).includes('if(!canDeleteOwnText(message)||'));
});

test('v207 delete completion cannot close the new group action menu or edit composer',()=>{
  const start=deleteBody.indexOf('void onDeleteMessage(message.id).then(()=>{');
  const end=deleteBody.indexOf('}).catch(reason=>{',start);
  assert.ok(start>=0&&end>start);
  const success=deleteBody.slice(start,end);
  const gate=success.indexOf('if(!currentGroupSend202(startedRevision207,mutationOwner207.current))return;');
  assert.ok(gate>=0);
  for(const required of [
    'setActionMessage(current=>current?.id===message.id?null:current);',
    'setEditingMessage(current=>current?.id===message.id?null:current);',
  ])assert.ok(success.indexOf(required)>gate,required);
});

test('v207 delete failure and busy cleanup ignore stale promises',()=>{
  const n=(deleteBody.match(/currentGroupSend202\(startedRevision207,mutationOwner207.current\)/g)||[]).length;
  assert.equal(n,3,'one confirmation gate + success + failure; cleanup uses an owned lock');
  assert.ok(deleteBody.includes("Alert.alert('Delete message'"));
  assert.ok(deleteBody.includes("finishGroupMutation216(startedRevision207,'delete',message.id);"));
  assert.ok(!deleteBody.includes('.catch(reason=>Alert.alert('));
});

test('v207 group switches mask edit UI immediately and expire the mutation busy revision',()=>{
  const scope=screen.slice(screen.indexOf('const editScope216='),
    screen.indexOf('const canEditOwnText='));
  assert.ok(scope.includes('setEditingMessage(null);setEditingText(\'\');'));
  assert.ok(scope.includes('visibleGroupEdit216('));
  assert.ok(scope.includes('const editBusy=groupMutationBusyRevision216===mutationOwner207.current.revision'));
  assert.ok(scope.includes('menuFocus269.current=null;'));
  assert.ok(scope.includes('},[activityId,userId,authToken]);'));
});

test('v207 system Delete alerts become invalid when app backgrounds',()=>{
  const scope=screen.slice(screen.indexOf('const mutationScope207='),
    screen.indexOf('const scopedOutbox202='));
  assert.ok(scope.includes("isForeground?'foreground':'background'"));
  assert.ok(scope.includes('nextGroupSendOwner202(mutationOwner207.current,mutationScope207)'));
  const before=owner('A|member|token|foreground',2);
  const hidden=nextGroupSendOwner202(before,'A|member|token|background');
  assert.equal(currentGroupSend202(before.revision,hidden),false);
});

test('v207 unmount cleanup expires the native alert even without a new render',()=>{
  const scope=screen.slice(screen.indexOf('const mutationScope207='),
    screen.indexOf('const scopedOutbox202='));
  assert.ok(scope.includes('useEffect(()=>()=>{mutationOwner207.current={'));
  assert.ok(scope.includes('revision:mutationOwner207.current.revision+1,'));
  const started=owner('A|member|foreground',4);
  const unmounted={...started,revision:started.revision+1};
  assert.equal(currentGroupSend202(started.revision,unmounted),false);
});

test("v207 a backgrounded edit expires its lock without erasing the active group's typed text",()=>{
  const setup=screen.slice(screen.indexOf('const editScope216='),
    screen.indexOf('const canEditOwnText='));
  assert.ok(screen.includes("const mutationScope207=photoScope124+'|'+(isForeground?'foreground':'background');"));
  assert.ok(setup.includes('const editScope216=sendOwner202.current.revision;'));
  assert.ok(setup.includes('revision:sendOwner202.current.revision,value'));
  assert.ok(!setup.includes("},[isForeground]);"));
});

test('v207 no new authorization bypass or duplicate mutation dispatch introduced',()=>{
  assert.ok(editBody.includes('canEditOwnText(editingMessage)'));
  assert.ok(deleteBody.includes('canDeleteOwnText(message)'));
  assert.equal((deleteBody.match(/void onDeleteMessage\(message.id\)/g)||[]).length,1);
  assert.equal((editBody.match(/await onEditMessage\(targetId207,text\)/g)||[]).length,1);
  assert.ok(screen.includes("chat.status==='ACTIVE'&&!message.id.startsWith('local-')"));
});

test('v207 group and pure owner TypeScript both parse',()=>{
  const source=read('../groupSendOwner202.ts');
  for(const [name,text,kind] of [
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
    ['groupSendOwner202.ts',source,ts.ScriptKind.TS],
  ]){
    const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
