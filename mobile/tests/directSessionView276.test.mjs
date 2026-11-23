import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canShowPrivateView276} from '../directSessionView276.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../directSessionView276.ts');
const screen=read('../DirectChatPanel.tsx');
const alice='alice|peer-1|token-1';
const renewed='alice|peer-1|token-2';

test('v276 committed, authenticated direct session renders normally',()=>{
 assert.equal(canShowPrivateView276(alice,alice,true),true);
});
test('v276 token-only refresh masks ALL previous session UI before cleanup',()=>{
 assert.equal(canShowPrivateView276(alice,renewed,true),false);
});
test('v276 peer switch hides old message/Reply/Edit controls',()=>{
 assert.equal(canShowPrivateView276(alice,'alice|peer-2|token-1',true),false);
});
test('v276 account switch hides prior conversation',()=>{
 assert.equal(canShowPrivateView276(alice,'bob|peer-1|token-1',true),false);
});
test('v276 authentication revocation fails closed even for matching scope',()=>{
 assert.equal(canShowPrivateView276(alice,alice,false),false);
});
test('v276 only explicit boolean true is authentication',()=>{
 for(const flag of [null,undefined,1,'true',{},[],0])
  assert.equal(canShowPrivateView276(alice,alice,flag),false);
});
test('v276 missing or malformed previously committed scope fails closed',()=>{
 for(const old of [null,undefined,'',0,{},[],false])
  assert.equal(canShowPrivateView276(old,alice,true),false);
});
test('v276 missing or malformed current scope fails closed',()=>{
 for(const current of [null,undefined,'',0,{},[],false])
  assert.equal(canShowPrivateView276(alice,current,true),false);
});
test('v276 returning to the same authenticated scope after a full reset can render',()=>{
 assert.equal(canShowPrivateView276(renewed,renewed,true),true);
});
test('v276 never confuses substring session identities',()=>{
 assert.equal(canShowPrivateView276(alice,alice+'2',true),false);
 assert.equal(canShowPrivateView276('user|a|token','user|a|token-extra',true),false);
});
test('v276 state owner is created from the actual token-aware session scope',()=>{
 assert.ok(screen.includes('const directScope156=userId+\'|\'+peerId+\'|\'+token;'));
 assert.ok(screen.includes('const [renderScope276,setRenderScope276]=useState(directScope156);'));
});
test('v276 loads reset scope and server history together in one effect',()=>{
 assert.ok(screen.includes('setRenderScope276(directScope156);setMessages([]);setError(\'\');setLoading(true);'));
 const effect=screen.indexOf('setRenderScope276(directScope156);setMessages([]);');
 const load=screen.indexOf('async function load(){',effect);
 assert.ok(effect>0&&load>effect);
 assert.ok(screen.includes('},[token,userId,peerId,isForeground,refresh]);'));
});
test('v276 privacy gate is after hooks and BEFORE rendering messages, editor or reply',()=>{
 const hook=screen.indexOf('const renderDirectMessage161=React.useCallback(');
 const gate=screen.indexOf('if(!canShowPrivateView276(renderScope276,directScope156,');
 const screenRoot=screen.indexOf('return <KeyboardAvoidingView style={styles.root}');
 assert.ok(hook>0&&gate>hook&&gate<screenRoot);
 // No private header, history, editor, Reply or failed outbox renders before gate.
 assert.ok(!screen.slice(gate,screenRoot).includes('peer.display_name'));
 assert.ok(screen.includes('accessibilityLabel="Loading private conversation"'));
 assert.ok(screen.includes('styles.sessionTransition276'));
});
test('v276 previous optimistic outbox session masking stays independently enabled',()=>{
 assert.ok(screen.includes('const scopedPending275=scopedPrivatePending275('));
 assert.ok(screen.includes('const scopedFailedNotice275=scopedPrivateNotice275('));
 assert.ok(screen.includes('const [renderScope276,setRenderScope276]=useState(directScope156);'));
});
test('v276 helper is pure and never handles private text or token values',()=>{
 for(const unsafe of ['console.', 'api(', 'fetch(', 'SecureStore', 'Clipboard.', 
  'setMessages(', 'setDraft(', '.focus(', 'setTimeout('])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v276 exact screen and helper parse without TypeScript/TSX syntax errors',()=>{
 for(const [path,source,kind] of [
  ['directSessionView276.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
