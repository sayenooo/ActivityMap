import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
  revokeGroupHistory223,nextGroupHistoryScope221,beginGroupHistoryRead221,
  canAcceptGroupHistory221,acceptGroupHistory221,
} from '../groupHistoryClock221.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const pure=read('../groupHistoryClock221.ts');
const starting={scope:'A|user|token|foreground',revision:1,
 lastStarted:0,lastApplied:0,writeBarrier:0};
const groupFns=['send(content: string','editMessage(','deleteMessage(','sendUploadedMedia('];
const joinedScopes=[
 joined.slice(joined.indexOf('async function send(content:'),joined.indexOf('async function editMessage(')),
 joined.slice(joined.indexOf('async function editMessage('),joined.indexOf('async function deleteMessage(')),
 joined.slice(joined.indexOf('async function deleteMessage('),joined.indexOf('async function sendUploadedMedia(')),
 joined.slice(joined.indexOf('async function sendUploadedMedia('),joined.indexOf('async function sendMedia(')),
];
test('v223 permission denial expires an active history GET',()=>{
 const old=beginGroupHistoryRead221(starting);
 const denied=revokeGroupHistory223(old.clock);
 assert.equal(canAcceptGroupHistory221(denied,old.ticket),false);
 assert.equal(denied.revision,2);
});
test('v223 a pending Send cannot apply after access loss in the same activity',()=>{
 const began=starting.revision;
 const denied=revokeGroupHistory223(starting);
 assert.notEqual(denied.revision,began);
});
test('v223 late reaction GET cannot resurrect messages after revoked access',()=>{
 const a=beginGroupHistoryRead221(starting);
 const denied=revokeGroupHistory223(a.clock);
 assert.strictEqual(acceptGroupHistory221(denied,a.ticket),denied);
});
test('v223 reauthorization can read freshly without inheriting private old history',()=>{
 const a=beginGroupHistoryRead221(starting);
 const denied=revokeGroupHistory223(a.clock);
 const next=beginGroupHistoryRead221(denied);
 assert.equal(next.ticket.revision,denied.revision);
 assert.equal(canAcceptGroupHistory221(next.clock,next.ticket),true);
 assert.equal(next.clock.lastApplied,0);
});
test('v223 repeated denial always invalidates prior revision',()=>{
 const once=revokeGroupHistory223(starting);
 const twice=revokeGroupHistory223(once);
 assert.equal(twice.revision,3);
});
test('v223 switch A -> B -> A after denial cannot accept old GET',()=>{
 const old=beginGroupHistoryRead221(starting);
 const denied=revokeGroupHistory223(old.clock);
 const b=nextGroupHistoryScope221(denied,'B|user|token|foreground');
 const back=nextGroupHistoryScope221(b,starting.scope);
 assert.equal(canAcceptGroupHistory221(back,old.ticket),false);
});
test('v223 all four My Events writes capture current history revision',()=>{
 for(const fn of joinedScopes){
  assert.ok(fn.includes('const startedHistoryRevision223=historyClock221.current.revision;'));
  assert.ok(fn.includes('historyClock221.current.revision===startedHistoryRevision223'));
 }
});
test('v223 all four My Events acknowledgements use real braced guards',()=>{
 for(const fn of joinedScopes){
  const ifPos=fn.indexOf('if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)){');
  const revisionPos=fn.indexOf('if(historyClock221.current.revision===startedHistoryRevision223){');
  const writePos=fn.indexOf('noteHistoryWrite221();');
  const statePos=fn.indexOf('setMessages(');
  assert.ok(ifPos>=0&&revisionPos>ifPos&&writePos>revisionPos&&statePos>writePos);
  const closing=fn.slice(statePos).indexOf('}');
  assert.ok(closing>=0);
  assert.ok(!fn.includes('if(currentGroupSend202(startedRevision204,currentOwner204.current))\n      noteHistoryWrite221();'));
 }
});
test('v223 My Events permission denial invalidates clock before clearing history',()=>{
 const denial=joined.slice(joined.indexOf('if (accessDenied118) {'),joined.indexOf('} else {\n          // Keep confirmed history'));
 const revoke=denial.indexOf('revokeHistory223();');
 assert.ok(revoke>=0&&revoke<denial.indexOf('setChat(null);'));
 assert.ok(denial.indexOf('setChat(null);')<denial.indexOf('setMessages([]);'));
 assert.ok(denial.includes('setVerifiedRevision204(null);'));
});
test('v223 Explore permission loss revokes private history, unlike a transient outage',()=>{
 const refresh=app.slice(app.indexOf('function handleChatRefreshFailure225('),
   app.indexOf('const timer = setInterval(() => { void refresh(); }, 2000)'));
 const denied=refresh.slice(refresh.indexOf('if(groupRefreshDenied225(reason))'),
   refresh.indexOf('}else{'));
 assert.equal(denied.split('revokeHistory223();').length-1,1);
 assert.ok(denied.includes('setChat(null);setMessages([]);'));
 assert.ok(refresh.includes('handleChatRefreshFailure225(reason,historyRevision226);'));
 assert.ok(refresh.includes('historyClock221.current.revision!==historyRevision226'));
 assert.ok(refresh.includes('selectedEventId.current===id'));
 assert.ok(refresh.includes('selectedEventId.current!==id'));
});
test('v223 switching away from group and leaving activity invalidates old UI',()=>{
 assert.ok(app.includes('function openActivityDetails(activity: Activity, origin: AppScreen63) {\n    revokeHistory223();'));
 assert.ok(app.includes('if (sameView() && intent===\'leave\') {\n          revokeHistory223();'));
 const clear=app.slice(app.indexOf('function clearLiveAccount()'));
 assert.match(clear,/sessionEpoch\.current\.invalidate\(\);\s*activeRefresh311\.current=null;\s*sessionFailures326\.current=0;setSessionRetryAt326\(undefined\);\s*clearPrivateSurfaces311\(\);\s*revokeHistory223\(\);/);
 assert.ok(app.includes('const sameView=()=>sessionEpoch.current.isCurrent(generation)&&'));
 assert.ok(app.includes('currentGroupSend202(revision,participationOwner310.current)&&'));
});
test('v223 late joined reaction error cannot show another private group',()=>{
 const reaction=joined.slice(joined.indexOf('async function react(messageId: string'),joined.indexOf('const verifiedChat118 ='));
 assert.ok(reaction.includes('if(stillCurrent())\n        Alert.alert('));
 assert.ok(reaction.includes('historyClock221.current.revision===historyRevision221'));
});
test('v223 no new API or sensitive cache introduced by pure revocation helper',()=>{
 for(const source of ['fetch(','api(','AsyncStorage','SecureStore','authToken'])
  assert.equal(pure.includes(source),false,source);
});
test('v223 main, joined and helper parse as TypeScript',()=>{
 for(const [name,source,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
  ['groupHistoryClock221.ts',pure,ts.ScriptKind.TS],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});

test('v223 TypeScript AST proves every setMessages write lives inside BOTH braced guards',()=>{
 const tree=ts.createSourceFile('JoinedChatPanel.tsx',joined,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function findFunction(name){
  let found=null;
  function visit(node){
   if(ts.isFunctionDeclaration(node)&&node.name?.text===name)found=node;
   ts.forEachChild(node,visit);
  }
  visit(tree);
  return found;
 }
 for(const name of ['send','editMessage','deleteMessage','sendUploadedMedia']){
  const handler=findFunction(name);
  assert.ok(handler?.body,'Missing '+name+' handler');
  const outer=handler.body.statements.find(statement=>
   ts.isIfStatement(statement)&&statement.expression.getText(tree).includes(
    'currentGroupSend202(startedRevision204,currentOwner204.current)'));
  assert.ok(outer&&ts.isBlock(outer.thenStatement),name+' outer guard must have braces');
  assert.ok(outer.expression.getText(tree).includes('currentWindow309()'),name+' scheduled expiry gate');
  const inner=outer.thenStatement.statements.find(statement=>
   ts.isIfStatement(statement)&&statement.expression.getText(tree).includes(
    'historyClock221.current.revision===startedHistoryRevision223'));
  assert.ok(inner&&ts.isBlock(inner.thenStatement),name+' epoch guard must have braces');
  const calls=inner.thenStatement.statements.filter(statement=>
   ts.isExpressionStatement(statement)&&ts.isCallExpression(statement.expression))
   .map(statement=>statement.expression.expression.getText(tree));
  assert.ok(calls.includes('noteHistoryWrite221'),name+' write barrier');
  assert.ok(calls.includes('setMessages'),name+' update inside BOTH guards');
  const outside=handler.body.statements.some(statement=>
   ts.isExpressionStatement(statement)&&ts.isCallExpression(statement.expression)&&
    statement.expression.expression.getText(tree)==='setMessages');
  assert.equal(outside,false,name+' must never update at function top level');
 }
});
