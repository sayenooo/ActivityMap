import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directDraftMayClear251 as mayClear} from '../directDraftIntent251.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const dm=read('../DirectChatPanel.tsx');
const helper=read('../directDraftIntent251.ts');
const vault=read('../chatDrafts.ts');

test('v251 unchanged confirmed private text clears the original draft',()=>{
 assert.equal(mayClear('Hello','Hello',3,3),true);
});
test('v251 new different text remains when old POST acknowledges late',()=>{
 assert.equal(mayClear('First','Second',3,4),false);
});
test('v251 retyped identical text remains distinct from first POST',()=>{
 assert.equal(mayClear('Hello','Hello',3,4),false);
});
test('v251 repeated emoji-only text is also a fresh draft',()=>{
 assert.equal(mayClear('❤️','❤️',6,7),false);
});
test('v251 Reply target can change while raw text stays identical',()=>{
 const A={content:'Yes',reply:'m1',epoch:9};
 const B={content:'Yes',reply:'m2',epoch:10};
 assert.equal(mayClear(A.content,B.content,A.epoch,B.epoch),false);
});
test('v251 programmatic invitation insertion counts as a new intent',()=>{
 assert.ok(dm.includes('changePrivateDraft130(invitationDraft70);'));
 assert.ok(!dm.includes('setDraft(invitationDraft70);'));
});
test('v251 a later confirmed ACK cannot erase a newer intentional invitation',()=>{
 assert.equal(mayClear('Meet at 5','Meet at 5',1,2),false);
});
test('v251 empty raw text never triggers a vault delete',()=>{
 assert.equal(mayClear('','',0,0),false);
});
test('v251 malformed text cannot clear an encrypted draft',()=>{
 for(const bad of [null,undefined,42,true,[],{}]){
  assert.equal(mayClear(bad,'Hi',1,1),false);
  assert.equal(mayClear('Hi',bad,1,1),false);
 }
});
test('v251 malformed editor epochs never match',()=>{
 for(const bad of [-1,Infinity,NaN,0.5,'0',null,undefined,{}]){
  assert.equal(mayClear('same','same',bad,0),false);
  assert.equal(mayClear('same','same',0,bad),false);
 }
});
test('v251 clearing a confirmed draft consumes that attempt generation',()=>{
 const send=dm.slice(dm.indexOf('async function send(){'),dm.indexOf('async function editOwnMessage(){'));
 assert.ok(send.includes('const submittedDraftEpoch251=draftEditEpoch251.current;'));
 assert.ok(send.includes('submittedDraftEpoch251,draftEditEpoch251.current'));
 assert.ok(send.includes('draftEditEpoch251.current+=1;'));
 assert.ok(send.indexOf('draftEditEpoch251.current+=1;')<send.indexOf("setDraft('');"));
});
test('v251 manual typing advances revision even if raw React value is same',()=>{
 const input=dm.slice(dm.indexOf('function changePrivateDraft130('),dm.indexOf('const [showInvite70,'));
 assert.ok(input.includes('draftEditEpoch251.current+=1;'));
 assert.ok(input.includes('latestDraft130.current=value;'));
 assert.ok(input.includes('setDraft(value);'));
});
test('v251 session switch invalidates pending older response',()=>{
 assert.ok(dm.includes('useEffect(()=>{draftEditEpoch251.current+=1;},[directScope156]);'));
 assert.ok(dm.includes('!isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
 assert.ok(dm.includes('latestDirectScope167.current!==directScope156'));
});
test('v251 failures keep original raw text and never auto resend',()=>{
 const send=dm.slice(dm.indexOf('async function send(){'),dm.indexOf('async function editOwnMessage(){'));
 assert.ok(send.includes("markDirectOutbox131(rows,localId131,'failed')"));
 assert.ok(send.includes('setFailedPending130(submittedDraft130)'));
 assert.equal((send.match(/await api<DirectMessage>/g)||[]).length,1);
});
test('v251 no network access, plaintext draft storage or fake timing in pure helper',()=>{
 for(const bad of ['fetch(', 'setTimeout(', 'setItemAsync', 'deleteItemAsync'])
  assert.ok(!helper.includes(bad),bad);
 assert.ok(vault.includes("private pending=new Map<string,Promise<void>>()"));
});
test('v251 helper and real private conversation UI parse',()=>{
 for(const [file,source,kind] of [
  ['directDraftIntent251.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
