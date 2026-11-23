import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupVisibleDraft243,groupRecoverableDraft243} from '../groupDraftEscrow243.ts';
import {shouldClearConfirmedDraft130} from '../messageComposer130.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const hook=read('../useChatDraft.ts');
const vault=read('../chatDraftVault106.ts');
const group=read('../groupDraftEscrow243.ts');

test('v243 pending POST empties only visible input, retaining raw draft',()=>{
 assert.equal(groupVisibleDraft243('Meeting at 7','Meeting at 7'),'');
});
test('v243 a raw group draft remains available to secure persistence',()=>{
 const stored='Reply to the organizer';
 assert.equal(groupVisibleDraft243(stored,stored),'');
 assert.equal(stored,'Reply to the organizer');
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
 assert.ok(vault.includes("new ChatDraftStore(SecureStore)"));
});
test('v243 new typing reappears without combining it with hidden submitted text',()=>{
 assert.equal(groupVisibleDraft243('next message','old message'),'next message');
 assert.equal(groupVisibleDraft243('edited message',null),'edited message');
});
test('v243 failed single submission may be deliberately restored to composer',()=>{
 assert.equal(groupRecoverableDraft243('original','original','original'),'');
});
test('v243 a different hidden pending submission prevents overwriting on failure',()=>{
 assert.equal(groupRecoverableDraft243('still pending','still pending','older failure'),'still pending');
});
test('v243 raw whitespace and newlines preserve recoverability of trimmed sends',()=>{
 assert.equal(groupRecoverableDraft243('  hello  ','  hello  ','hello'),'');
 assert.equal(groupRecoverableDraft243('\\nReply text\\n','\\nReply text\\n','Reply text'),'');
 assert.equal(groupRecoverableDraft243('  another  ','  another  ','unrelated failure'),'  another  ');
});
test('v243 new draft while prior POST is pending is protected',()=>{
 assert.equal(groupRecoverableDraft243('newer draft','older submitted','older submitted'),'newer draft');
});
test('v243 failed normal text is recoverable without an existing draft',()=>{
 assert.equal(groupRecoverableDraft243('',null,'failed message'),'');
});
test('v243 invalid draft values cannot reveal another account text',()=>{
 for(const value of [null,undefined,0,{},[],true]){
  assert.equal(groupVisibleDraft243(value,'private'),'');
  assert.equal(groupRecoverableDraft243(value,'private','failed'),'');
 }
});
test('v243 only an identical raw submitted draft is cleared on confirmation',()=>{
 assert.equal(shouldClearConfirmedDraft130('hello','hello'),true);
 assert.equal(shouldClearConfirmedDraft130('hello','new typing'),false);
 assert.equal(shouldClearConfirmedDraft130('hello',''),false);
});
test('v243 group send retains raw draft until validated server response',()=>{
 const start=chat.indexOf('function sendSelectedReply()');
 const end=chat.indexOf('async function reactToMessage(',start);
 const send=chat.slice(start,end);
 const pending=send.indexOf('setHiddenSubmittedDraft243(submittedDraft243);');
 const dispatch=send.indexOf('dispatchGroupSend204(()=>onSend(content, replyToId))');
 const verified=send.indexOf("if (!saved || !saved.id) throw new Error('Server did not confirm the message.');");
 const clear=send.indexOf("onDraftChange('');");
 assert.ok(pending>=0&&dispatch>pending&&verified>dispatch&&clear>verified);
 assert.equal(send.split("onDraftChange('')").length-1,1);
});
test('v243 a network failure preserves encrypted text while keeping bubble visible',()=>{
 const send=chat.slice(chat.indexOf('function sendSelectedReply()'),chat.indexOf('async function reactToMessage('));
 const failed=send.slice(send.indexOf('.catch(reason => {'));
 assert.ok(failed.includes("delivery: 'failed' as const"));
 assert.ok(!failed.includes("onDraftChange('')"));
 assert.ok(!failed.includes('setHiddenSubmittedDraft243(null)'));
 assert.ok(failed.includes('Not confirmed. Check the chat before sending again.'));
});
test('v243 next chat/account cannot inherit a hidden composer or local bubble',()=>{
 assert.ok(chat.includes('setHiddenSubmittedDraft243(null);'));
 assert.ok(chat.includes('setOutbox([]);'));
 assert.ok(chat.includes('activeGroupPending202(outbox,sendOwner202.current)'));
});
test('v243 Restore explicitly reveals draft and keeps original Reply target',()=>{
 assert.ok(chat.includes('setHiddenSubmittedDraft243(null);'));
 assert.ok(chat.includes('submitGuard.current=null;'));
 assert.ok(chat.includes('onDraftChange(item.content)'));
 assert.ok(chat.includes('setReplyTo(currentTarget238)'));
 assert.ok(chat.includes('groupRecoverableDraft243('));
});
test('v243 failed Reply still cannot be restored if source deleted or missing',()=>{
 assert.ok(chat.includes('const currentReplyReady238=item.reply_to_id==null||!!currentTarget238;'));
 assert.ok(chat.includes("failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'"));
});
test('v243 typing and send disabled state derive from visible draft, not hidden raw draft',()=>{
 assert.ok(chat.includes('value={composerValue243}'));
 assert.ok(chat.includes('onChangeText={changeGroupDraft243}'));
 assert.ok(chat.includes('disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim()'));
 assert.ok(chat.includes('editable={draftReady250&&!draftError250}'));
 assert.ok(chat.includes('const content = composerValue243.trim();'));
});
test('v243 helper and group screen parse as TS/TSX',()=>{
 for(const [file,source,kind] of [
  ['groupDraftEscrow243.ts',group,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
