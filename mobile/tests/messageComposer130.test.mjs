import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {CHAT_TEXT_LIMIT130,CHAT_LIMIT_WARNING_AT130,composerLimitHint130,
  shouldClearConfirmedDraft130} from '../messageComposer130.ts';

const read=(p)=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const source=read('../messageComposer130.ts');

test('v130 chat text matches the 2000-character send contract',()=>{
 assert.equal(CHAT_TEXT_LIMIT130,2000);
 assert.equal(CHAT_LIMIT_WARNING_AT130,1800);
});
test('v130 normal short messages never display distracting counters',()=>{
 for(const value of ['',null,undefined,{},[],0,'hello','a'.repeat(1799)])
  assert.equal(composerLimitHint130(value),'');
});
test('v130 counter appears only near the actual character limit',()=>{
 assert.equal(composerLimitHint130('a'.repeat(1800)),'1800 / 2000');
 assert.equal(composerLimitHint130('a'.repeat(1999)),'1999 / 2000');
});
test('v130 limit reached and old overlength drafts are explained truthfully',()=>{
 assert.equal(composerLimitHint130('a'.repeat(2000)),'2000 / 2000 · Limit reached');
 assert.equal(composerLimitHint130('a'.repeat(2001)),'2001 / 2000 · Shorten message');
 assert.equal(composerLimitHint130('a'.repeat(3000)),'3000 / 2000 · Shorten message');
});
test('v130 confirmed direct send clears only the exact unchanged raw draft',()=>{
 assert.equal(shouldClearConfirmedDraft130('hello','hello'),true);
 assert.equal(shouldClearConfirmedDraft130(' hello ',' hello '),true);
 assert.equal(shouldClearConfirmedDraft130('hello','hello!'),false);
 assert.equal(shouldClearConfirmedDraft130('hello','hello again'),false);
 assert.equal(shouldClearConfirmedDraft130('hello',''),false);
});
test('v130 invalid or empty submissions never erase a draft',()=>{
 for(const value of ['',null,undefined,42,{},[]])
  assert.equal(shouldClearConfirmedDraft130(value,value),false);
 assert.equal(shouldClearConfirmedDraft130('hello',null),false);
 assert.equal(shouldClearConfirmedDraft130('hello',42),false);
});
test('v130 the helper does not send, fetch, persist or mutate accounts',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','setDraft(','Keyboard.dismiss('])
  assert.ok(!source.includes(forbidden),forbidden);
});
test('v130 group typing limits match backend and explicit Send remains single-action',()=>{
 assert.ok(group.includes('maxLength={CHAT_TEXT_LIMIT130}'));
 assert.ok(group.includes('content.length>CHAT_TEXT_LIMIT130'));
 assert.ok(group.includes('disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}'));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(group.includes('submitBehavior="newline"'));
 assert.ok(!group.includes('maxLength={3000}'));
});
test('v130 group counter appears conditionally without blocking normal typing',()=>{
 assert.ok(group.includes('!!composerLimitHint130(editingMessage?editingText:composerValue243)&&<Text accessibilityLiveRegion="polite"'));
 assert.ok(group.includes('style={styles.composerLimitHint130}>'));
  assert.ok(group.includes('{composerLimitHint130(editingMessage?editingText:composerValue243)}'));
 assert.ok(group.includes("color:AM108.muted"));
});
test('v130 direct composer remains editable while send is in flight',()=>{
 assert.ok(dm.includes('onChangeText={changePrivateDraft130}'));
 assert.ok(dm.includes('latestDraft130.current=value;'));
 assert.ok(dm.includes('setDraft(value);'));
 assert.ok(!dm.includes('editable={!sending}'));
 assert.ok(dm.includes('sendLock.current=true'));
 assert.ok(dm.includes('disabled={!draftReady70||draftLoadError70||!draft.trim()||sending||'));
 assert.ok(dm.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
});
test('v130 direct send preserves all newer typing after server confirmation',()=>{
 assert.ok(dm.includes('const submittedDraft130=draft;'));
 assert.ok(dm.includes('if(directDraftMayClear251(submittedDraft130,latestDraft130.current,'));
 assert.ok(dm.includes("latestDraft130.current='';"));
 assert.ok(dm.includes("setDraft('');"));
 assert.ok(dm.includes('const current=instance.current;'));
 assert.ok(dm.includes('if(current!==instance.current||'));
 assert.ok(dm.includes('!isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
});
test('v130 direct send cannot clear a newer reply target',()=>{
 assert.ok(dm.includes('latestReplyId130.current=replyTo?.id??null;'));
 assert.ok(dm.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
 assert.ok(dm.includes('replyId?{content,reply_to_id:replyId}:{content}'));
});
test('v130 failed older private sends remain retrievable if newer draft exists',()=>{
 assert.ok(dm.includes('if(latestDraft130.current!==submittedDraft130)'));
 assert.ok(dm.includes('setFailedPending130(submittedDraft130)'));
 assert.ok(dm.includes('accessibilityLabel="Copy earlier unsent private message"'));
 assert.ok(dm.includes('Clipboard.setStringAsync(failedPending130)'));
 assert.ok(dm.includes('accessibilityLabel="Dismiss earlier unsent private message"'));
 assert.ok(dm.includes('setFailedPending130(null);'));
 assert.ok(!dm.includes('setTimeout(()=>send('));
});
test('v130 direct chat scroll can dismiss iPhone keyboard interactively',()=>{
 assert.ok(dm.includes("keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}"));
 assert.ok(dm.includes('keyboardShouldPersistTaps="handled"'));
 assert.ok(dm.includes('behavior={Platform.OS===\'ios\'?\'padding\':undefined}'));
});
test('v130 direct input keeps multiline Return distinct from Send',()=>{
 assert.ok(dm.includes('maxLength={CHAT_TEXT_LIMIT130} returnKeyType="default"'));
 assert.ok(dm.includes('submitBehavior="newline"'));
 assert.ok(dm.includes('onPress={()=>void send()}'));
 assert.ok(!dm.includes('onSubmitEditing={()=>void send()}'));
});
test('v130 both chats share quiet character counters and safe UI size',()=>{
 for(const screen of [group,dm]){
  assert.ok(screen.includes("import {CHAT_TEXT_LIMIT130,composerLimitHint130"));
  assert.ok(screen.includes('composerLimitHint130:{fontSize:11,color:'));
  assert.ok(screen.includes('minHeight:48'));
 }
 // Editing a group message reuses the same composer but the counter must
 // use the edit text, never the newer unrelated unsent draft.
 assert.ok(group.includes('{composerLimitHint130(editingMessage?editingText:composerValue243)}'));
 assert.ok(dm.includes("{composerLimitHint130(editingMessage?editingText:draft)}"));
});
test('v130 touched screens and helper parse as valid TS/TSX',()=>{
 for(const [file,body,kind] of [
  ['messageComposer130.ts',source,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(file,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
