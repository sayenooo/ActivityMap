import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directVisibleIndex156} from '../privateVirtualJump156.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const screen=read('../DirectChatPanel.tsx');
const row=(id,deleted_at=null)=>({id,deleted_at});
const verified=Array.from({length:100},(_,i)=>row('message-'+i));
const replyReady=(rows,id)=>id===null||directVisibleIndex156(rows,id)>=0;
const sendStart=screen.indexOf('  async function send(){');
const sendEnd=screen.indexOf('  async function editOwnMessage(){',sendStart);
const send=screen.slice(sendStart,sendEnd);
const replyStart=screen.indexOf('    {!editingMessage&&!!replyTo&&<View style={styles.replyComposer}>');
const replyEnd=screen.indexOf('    <View style={styles.composer}>',replyStart);
const preview=screen.slice(replyStart,replyEnd);
const input=screen.slice(replyEnd,screen.indexOf('  </KeyboardAvoidingView>;',replyEnd));

test('v165 no Reply target leaves a regular message send available',()=>{
 assert.equal(replyReady([],null),true);
});
test('v165 confirmed first message is a valid Reply original',()=>{
 assert.equal(replyReady(verified,'message-0'),true);
});
test('v165 confirmed last message is a valid Reply original',()=>{
 assert.equal(replyReady(verified,'message-99'),true);
});
test('v165 absent original must block Reply sending',()=>{
 assert.equal(replyReady(verified,'missing'),false);
});
test('v165 deleted original must block Reply sending',()=>{
 assert.equal(replyReady([row('message-3','2026-11-21')],'message-3'),false);
});
test('v165 locally optimistic message cannot authorize a Reply',()=>{
 assert.equal(replyReady([row('local-direct-1')],'local-direct-1'),false);
});
test('v165 a removed original blocks send even after it was once loaded',()=>{
 assert.equal(replyReady([row('message-1')],'message-1'),true);
 assert.equal(replyReady([], 'message-1'),false);
});
test('v165 updated deleted tombstone blocks previously valid original',()=>{
 assert.equal(replyReady([row('message-1','2026-11-21')],'message-1'),false);
});
test('v165 invalid target IDs cannot bypass the guard',()=>{
 for(const id of [undefined,'',13,false,{},'x'.repeat(129)])
  assert.equal(directVisibleIndex156(verified,id),-1,String(id));
});
test('v165 oversized untrusted message snapshots block a Reply',()=>{
 assert.equal(replyReady(Array.from({length:201},(_,i)=>row('m'+i)),'m99'),false);
});
test('v165 Send click revalidates original before setting sendLock',()=>{
 const guard=send.indexOf('if(replyId&&directVisibleIndex156(messages,replyId)<0){');
 const sendLock=send.indexOf('sendLock.current=true;');
 assert.ok(guard>send.indexOf('const replyId=replyTo?.id;')&&sendLock>guard);
 assert.ok(send.slice(guard,sendLock).includes('return;'));
});
test('v165 existing deleted Reply error remains specific',()=>{
 assert.ok(send.includes('if(replyId&&messageById.get(replyId)?.deleted_at){'));
 assert.ok(send.includes('Original message was deleted. Cancel Reply and try again.'));
});
test('v165 missing original explains cancellation instead of auto-sending',()=>{
 assert.ok(send.includes('Original message unavailable. Cancel Reply to send your message.'));
});
test('v165 invalid Reply never creates optimistic sent-looking bubble',()=>{
 assert.ok(send.indexOf('if(replyId&&directVisibleIndex156(messages,replyId)<0){')<
  send.indexOf('setPendingDirect131(rows=>[...rows,optimistic131].slice(-20))'));
});
test('v165 invalid Reply never calls network API',()=>{
 assert.ok(send.indexOf('if(replyId&&directVisibleIndex156(messages,replyId)<0){')<
  send.indexOf('const saved=await api<DirectMessage>('));
});
test('v165 pre-send validation does not destroy typing or Reply target',()=>{
 const beforeLock=send.slice(0,send.indexOf('sendLock.current=true;'));
 for(const unsafe of ['setDraft(', 'setReplyTo(null)', 'setPendingDirect131(', 'sendLock.current=true'])
  assert.ok(!beforeLock.includes(unsafe),unsafe);
});
test('v165 unavailable state derives from same verified Reply navigation',()=>{
 assert.ok(screen.includes('const replyUnavailable165=!!replyTo&&!replyPreviewTarget163;'));
 assert.ok(screen.includes('replyTo&&directVisibleIndex156(messages,replyTo.id)>=0?replyTo.id:null'));
});
test('v165 unavailable Reply disables Send and disabled styling',()=>{
 assert.ok(input.includes('replyUnavailable165)&&styles.disabled]'));
 assert.ok(input.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
});
test('v165 empty, busy, and oversized draft still disable Send',()=>{
 assert.ok(input.includes('disabled={!draftReady70||draftLoadError70||!draft.trim()||sending||'));
 assert.ok(input.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
});
test('v165 screen reader hears why the reply cannot be sent',()=>{
 assert.ok(input.includes('accessibilityHint={replyUnavailable165'));
 assert.ok(input.includes('Cancel Reply to unavailable original before sending'));
});
test('v165 in-chat guidance explains unavailable original while keeping draft',()=>{
 assert.ok(preview.includes('Original message unavailable · Cancel Reply to send'));
 assert.ok(input.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
});
test('v165 Cancel Reply remains independently available',()=>{
 assert.ok(preview.includes('accessibilityLabel="Cancel private reply"'));
 assert.ok(preview.includes('onPress={()=>setReplyTo(null)}'));
});
test('v165 valid Reply still submits real reply_to_id with existing API',()=>{
 assert.ok(send.includes('replyId?{content,reply_to_id:replyId}:{content}'));
 assert.ok(send.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
});
test('v165 existing authenticated Reply preview and navigation stay intact',()=>{
 assert.ok(preview.includes('committedHistory159.current.scope!==directScope156'));
 assert.ok(preview.includes('scrollToPrivateReply127(replyPreviewTarget163);'));
});
test('v165 Reply conditional closes before regular composer; v164 regression',()=>{
 assert.ok(preview.trimEnd().endsWith('</View>}'));
 assert.ok(input.startsWith('    <View style={styles.composer}>'));
});
test('v165 React Native TSX parses without JSX syntax errors',()=>{
 const parsed=ts.createSourceFile('DirectChatPanel.tsx',screen,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
