import {test} from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {visibleDirectMessages131,pruneDirectOutbox131,markDirectOutbox131}
 from '../directOutbox131.ts';

const source=readFileSync(new URL('../directOutbox131.ts',import.meta.url),'utf8');
const dm=readFileSync(new URL('../DirectChatPanel.tsx',import.meta.url),'utf8');
const confirmed=(id,content)=>({
 id,sender_id:'myself',content,sent_at:'2026-11-19T11:00:00Z',
});
const local=(id,content,delivery='sending',savedId)=>({
 id:'local-direct-'+id,sender_id:'myself',content,
 sent_at:'2026-11-19T11:00:01Z',delivery,savedId,
});

test('v131 new private messages appear immediately before any POST response',()=>{
 const pending=local('1','hello');
 assert.deepEqual(visibleDirectMessages131([],[pending]),[pending]);
});
test('v131 confirmed history and local pending preserve their original order',()=>{
 const server=[confirmed('a','old'),confirmed('b','newer')];
 const rows=[local('1','sending'),local('2','also sending')];
 assert.deepEqual(visibleDirectMessages131(server,rows).map(m=>m.id),
  ['a','b','local-direct-1','local-direct-2']);
 assert.equal(server.length,2);
 assert.equal(rows.length,2);
});
test('v131 an exact confirmed ID hides only its matching optimistic bubble',()=>{
 const server=[confirmed('uuid-111','hello')];
 const optimistic=[local('1','hello','sent','uuid-111'),local('2','hello')];
 assert.deepEqual(visibleDirectMessages131(server,optimistic).map(m=>m.id),
  ['uuid-111','local-direct-2']);
 assert.deepEqual(pruneDirectOutbox131(optimistic,server).map(m=>m.id),
  ['local-direct-2']);
});
test('v131 never reconciles by text, timestamp, sender or reply',()=>{
 const server=[confirmed('different-server-id','same words')];
 const provisional=local('1','same words');
 assert.equal(visibleDirectMessages131(server,[provisional]).length,2);
 assert.equal(pruneDirectOutbox131([provisional],server).length,1);
});
test('v131 confirmed responses that are not yet in the history keep their exact pending marker',()=>{
 const pending=local('1','hello','sent','uuid-11');
 assert.deepEqual(visibleDirectMessages131([], [pending]),[pending]);
 assert.deepEqual(pruneDirectOutbox131([pending],[]),[pending]);
});
test('v131 invalid/unowned local IDs never enter the verified display',()=>{
 const untrusted={...local('1','hello'),id:'server-spoof'};
 assert.deepEqual(visibleDirectMessages131([],[untrusted]),[]);
});
test('v131 local outbox is capped to 20 entries so it cannot grow without bound',()=>{
 const pending=Array.from({length:35},(_,i)=>local(String(i),'message '+i));
 const rows=visibleDirectMessages131([],pending);
 assert.equal(rows.length,20);
 assert.equal(rows[0].id,'local-direct-15');
});
test('v131 successful POST marks one exact local ID with its server ID',()=>{
 const sent=markDirectOutbox131([local('1','same'),local('2','same')],
  'local-direct-1','sent','server-1');
 assert.equal(sent[0].savedId,'server-1');
 assert.equal(sent[0].delivery,'sent');
 assert.equal(sent[1].delivery,'sending');
 assert.equal(sent[1].savedId,undefined);
});
test('v131 failure keeps the original text, does not invent a server ID',()=>{
 const row=local('3','my private draft');
 const failed=markDirectOutbox131([row],'local-direct-3','failed')[0];
 assert.equal(failed.content,row.content);
 assert.equal(failed.savedId,undefined);
 assert.equal(failed.delivery,'failed');
 assert.match(failed.deliveryError,/Not confirmed/);
});
test('v131 unknown local IDs never change a pending message',()=>{
 const pending=[local('1','keep it')];
 assert.deepEqual(markDirectOutbox131(pending,'local-direct-99','failed'),pending);
});
test('v131 local bubbles never feed search, invitations or server-authorized operations',()=>{
 assert.ok(dm.includes('const [messages,setMessages]=useState<DirectMessage[]>([])'));
 assert.ok(dm.includes('const [pendingDirect131,setPendingDirect131]=useState<DirectOutboxMessage131[]>([])'));
 assert.ok(dm.includes('visibleDirectMessages131(messages,pendingDirect131).slice(messages.length)'));
 assert.ok(dm.includes('findMessageMatches(messages,searchText)'));
 assert.ok(dm.includes('listChatInvitations78(messages)'));
 assert.ok(dm.includes('messageById=useMemo(()=>new Map<string,DirectMessage>'));
 assert.ok(dm.includes('renderItem={renderDirectMessage161}'));
 assert.ok(dm.includes('optimisticVisible131.map(message=>'));
});
test('v131 sending immediately creates an accessible pending bubble and locks double taps',()=>{
 assert.ok(dm.includes('sendLock.current=true;setSending(true);setError(\'\')'));
 assert.ok(dm.includes("delivery:'sending'"));
 assert.ok(dm.includes('setPendingDirect131(rows=>[...rows,optimistic131].slice(-20))'));
 assert.ok(dm.includes("pending.delivery==='sent'?'Private message sent':'Private message not confirmed'"));
 assert.ok(dm.includes('disabled={!draftReady70||draftLoadError70||!draft.trim()||sending||'));
 assert.ok(dm.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
});
test('v131 server result is reconciled by saved.id, never content-matched',()=>{
 assert.ok(dm.includes('if(!validDirectMessage(saved))throw new Error'));
 assert.ok(dm.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
 assert.ok(dm.includes("setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'sent',saved.id))"));
 assert.ok(dm.includes('pruneDirectOutbox131(rows,messages)'));
 assert.ok(!source.includes('content==='));
});
test('v131 failures preserve local text without any automatic network retry',()=>{
 assert.ok(dm.includes("setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'failed'))"));
 assert.ok(dm.includes("pending.delivery==='failed'&&<View"));
 assert.ok(dm.includes('accessibilityLabel="Restore failed private draft"'));
 assert.ok(dm.includes('if(!draftReady70||draftLoadError70||draft.trim()||sending)return;'));
 assert.ok(dm.includes('accessibilityLabel="Copy failed private message"'));
 assert.ok(dm.includes('accessibilityLabel="Dismiss failed private message"'));
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('setTimeout('));
});
test('v131 sent and read status never fabricate a peer read receipt',()=>{
 assert.ok(dm.includes("mine&&read?' · ✓✓ Read':''"));
 assert.ok(dm.includes('read={!!message.read_at}'));
 assert.ok(dm.includes("mine&&!read?' · ✓ Sent':''"));
 assert.ok(dm.includes("pending.delivery==='sending'?'◷ Sending…':"));
 assert.ok(dm.includes("pending.delivery==='failed'?'! Not confirmed':'✓ Sent'"));
});
test('v131 optimistic state is cleared when peer/account changes',()=>{
 assert.ok(dm.includes('setFailedPending130(null);setPendingDirect131([]);'));
 assert.ok(dm.includes('},[peerId,userId]);'));
 assert.ok(dm.includes('if(current!==instance.current||'));
 assert.ok(dm.includes('!isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
 assert.ok(dm.includes('if(current===instance.current&&'));
 assert.ok(dm.includes('isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
 assert.ok(dm.includes("setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'failed'))"));
 assert.ok(dm.includes('// Changed session while POST was in flight: do not touch another chat.'));
});
test('v131 private composer looks empty immediately but preserves unsent draft on device',()=>{
 assert.ok(dm.includes("const [hiddenSubmittedDraft131,setHiddenSubmittedDraft131]=useState<string|null>(null)"));
 assert.ok(dm.includes("const composerValue131=hiddenSubmittedDraft131===draft?'':draft"));
 assert.ok(dm.includes('setHiddenSubmittedDraft131(submittedDraft130);'));
 assert.ok(dm.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
 assert.ok(dm.includes("useChatDraft(userId,'private',peer.user_id)"));
});
test('v131 fresh typing replaces the visible input without appending old sent text',()=>{
 assert.ok(dm.includes('function changePrivateDraft130(value:string){'));
 assert.ok(dm.includes('setHiddenSubmittedDraft131(null);'));
 assert.ok(dm.includes('latestDraft130.current=value;'));
 assert.ok(dm.includes('setDraft(value);'));
 assert.ok(dm.includes('if(directDraftMayClear251(submittedDraft130,latestDraft130.current,'));
});
test('v131 a finished request unhides unsent text on errors and clears only confirmed originals',()=>{
 assert.ok(dm.includes('}finally{'));
 assert.ok(dm.includes('if(latestDirectScope167.current===directScope156&&'));
 assert.ok(dm.includes('isActiveDirectSend167(sendOwner167.current,directScope156,localId131)){'));
 assert.ok(dm.includes('sendOwner167.current=null;'));
 assert.ok(dm.includes('sendLock.current=false;'));
 assert.ok(dm.includes('setHiddenSubmittedDraft131(null);'));
 assert.ok(dm.includes("setDraft('');"));
 assert.ok(dm.includes("setFailedPending130(submittedDraft130)"));
 assert.ok(dm.includes('setHiddenSubmittedDraft131(null);'));
 assert.ok(dm.includes('setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,\'failed\'))'));
});
test('v131 updated files still parse as TypeScript and TSX',()=>{
 for(const [filename,text,kind] of [
  ['directOutbox131.ts',source,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],filename);
 }
});
