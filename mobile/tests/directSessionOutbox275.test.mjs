import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {scopedPrivatePending275,scopedPrivateNotice275} from '../directSessionOutbox275.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../directSessionOutbox275.ts');
const screen=read('../DirectChatPanel.tsx');
const row={id:'local-direct-5',content:'old private text',delivery:'failed'};
const a='me|peer|token-A',b='me|peer|token-B',other='me|other|token-A';
const rowSet=[row];

test('v275 a current session still displays its locally failed and sending rows',()=>{
 const pending=[row,{...row,id:'local-direct-6',delivery:'sending'}];
 assert.strictEqual(scopedPrivatePending275(pending,a,a),pending);
 assert.equal(scopedPrivateNotice275('earlier text',a,a),'earlier text');
});
test('v275 token-only change masks the previous session before effects',()=>{
 assert.deepEqual(scopedPrivatePending275(rowSet,a,b),[]);
 assert.equal(scopedPrivateNotice275('earlier text',a,b),null);
});
test('v275 a peer change also masks old failed bubbles and notice',()=>{
 assert.deepEqual(scopedPrivatePending275(rowSet,a,other),[]);
 assert.equal(scopedPrivateNotice275('earlier text',a,other),null);
});
test('v275 a user/account change masks previous private outbox',()=>{
 assert.deepEqual(scopedPrivatePending275(rowSet,a,'different|peer|token-A'),[]);
 assert.equal(scopedPrivateNotice275('earlier text',a,'different|peer|token-A'),null);
});
test('v275 absent, malformed or empty session identifiers fail closed',()=>{
 for(const owner of [null,undefined,'',1,{},false])
  assert.deepEqual(scopedPrivatePending275(rowSet,owner,a),[]);
 for(const owner of [null,undefined,'',1,{}])
  assert.equal(scopedPrivateNotice275('earlier text',owner,a),null);
});
test('v275 malformed rows and missing notices do not appear',()=>{
 for(const rows of [null,undefined,{},'unsent',42])
  assert.deepEqual(scopedPrivatePending275(rows,a,a),[]);
 for(const notice of [null,undefined,'',false,{},[]])
  assert.equal(scopedPrivateNotice275(notice,a,a),null);
});
test('v275 mask is stable across repeated renders without allocations',()=>{
 const first=scopedPrivatePending275(rowSet,a,b);
 assert.strictEqual(scopedPrivatePending275(rowSet,a,b),first);
 assert.strictEqual(scopedPrivatePending275(rowSet,a,a),rowSet);
});
test('v275 masking does not mutate, delete or scrub original local objects',()=>{
 const before=JSON.stringify(rowSet);
 scopedPrivatePending275(rowSet,a,b);
 assert.equal(JSON.stringify(rowSet),before);
 assert.equal(rowSet.length,1);
});
test('v275 token-aware session identity exists BEFORE optimistic state hooks',()=>{
 const session=screen.indexOf("const directScope156=userId+'|'+peerId+'|'+token;");
 const pending=screen.indexOf('const [pendingDirect131,setPendingDirect131]=useState<');
 assert.ok(session>0&&session<pending);
 assert.ok(screen.includes('const [pendingScope275,setPendingScope275]=useState(directScope156)'));
});
test('v275 private optimistic UI consumes only scoped pending rows',()=>{
 assert.ok(screen.includes('const scopedPending275=scopedPrivatePending275('));
 assert.ok(screen.includes('pendingDirect131,pendingScope275,directScope156)'));
 assert.ok(screen.includes('visibleDirectMessages131(messages,scopedPending275).slice(messages.length)'));
 assert.ok(screen.includes('[messages,scopedPending275]'));
});
test('v275 same peer/token rotation clears the original outbox and notice',()=>{
 assert.ok(screen.includes('setFailedPending130(null);setPendingDirect131([]);setPendingScope275(directScope156);'));
 assert.ok(screen.includes('},[peerId,userId,token]);'));
 assert.ok(!screen.includes('},[peerId,userId]);'));
});
test('v275 failed and empty states cannot show prior token optimistic bubbles',()=>{
 assert.ok(screen.includes("scopedPending275.some(row=>row.delivery==='failed')"));
 assert.ok(screen.includes('scopedPending275.length===0?<View style={styles.emptyChat85}>'));
 assert.ok(screen.includes('const pending=scopedPending275.find(row=>row.id===message.id)'));
});
test('v275 earlier unsent notice is masked on token change before effect cleanup',()=>{
 assert.ok(screen.includes('const scopedFailedNotice275=scopedPrivateNotice275('));
 assert.ok(screen.includes('failedPending130,pendingScope275,directScope156)'));
 assert.ok(screen.includes("!!scopedFailedNotice275&&!scopedPending275.some"));
});
test('v275 committed failed action cache receives only scoped outbox and notice',()=>{
 assert.ok(screen.includes('scope:directScope156,rows:scopedPending275,notice:scopedFailedNotice275'));
 assert.ok(screen.includes('},[directScope156,scopedPending275,scopedFailedNotice275]);'));
 assert.ok(screen.includes("committedFailedOutbox274.current={scope:'',rows:[],notice:null};"));
});
test('v275 active authenticated send, outbox and encrypted confirmation remain',()=>{
 assert.ok(screen.includes('sendOwner167.current={scope:directScope156,localId:localId131};'));
 assert.ok(screen.includes('setPendingDirect131(rows=>[...rows,optimistic131].slice(-20))'));
 assert.ok(screen.includes('isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
 assert.ok(screen.includes('void chatDraftVault106.confirmSent252(draftTicket252).catch(()=>{});'));
 assert.ok(screen.includes("setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'failed'))"));
});
test('v275 client never exposes token or failed content via the new helper',()=>{
 for(const unsafe of ['console.', 'api(', 'fetch(', 'AsyncStorage','SecureStore',
  'Clipboard.', 'setDraft(', 'setMessages(', '.focus(', 'setTimeout('])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v275 helper and private TSX screen parse as TypeScript',()=>{
 for(const [filename,source,kind] of [
  ['directSessionOutbox275.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
