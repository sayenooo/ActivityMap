import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupReadOnlyComposer242} from '../groupReadOnlyComposer242.ts';
import {OFFLINE_CHAT_NOTICE225,RECHECK_CHAT_NOTICE227}
 from '../groupRefreshRecovery225.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupReadOnlyComposer242.ts');
const app=read('../App.tsx');
const chat=read('../ChatScreen.tsx');
const joined=read('../JoinedChatPanel.tsx');
const closed='Messaging is closed. You can still read the conversation.';

test('v242 temporary network outage is not presented as permanent chat closure',()=>{
 const state=groupReadOnlyComposer242('READ_ONLY',OFFLINE_CHAT_NOTICE225);
 assert.equal(state.retryable,true);
 assert.match(state.text,/Connection interrupted/);
 assert.ok(!state.text.includes('closed'));
});
test('v242 reopening a group is presented as verification, not membership loss',()=>{
 const state=groupReadOnlyComposer242('READ_ONLY',RECHECK_CHAT_NOTICE227);
 assert.equal(state.retryable,true);
 assert.match(state.text,/Checking chat access/);
});
test('v242 genuine closed conversation remains read-only without retry affordance',()=>{
 const value=groupReadOnlyComposer242('READ_ONLY','Event finished');
 assert.deepEqual(value,{text:closed,retryable:false});
});
test('v242 missing notice never creates fake retry eligibility',()=>{
 for(const notice of [null,undefined,'',{},[],false,'Connection interrupted'])
  assert.deepEqual(groupReadOnlyComposer242('READ_ONLY',notice),
    {text:closed,retryable:false});
});
test('v242 ACTIVE status never advertises reconnect or closed composer',()=>{
 for(const notice of [null,OFFLINE_CHAT_NOTICE225,RECHECK_CHAT_NOTICE227])
  assert.deepEqual(groupReadOnlyComposer242('ACTIVE',notice),
    {text:'',retryable:false});
});
test('v242 malformed status never grants retry',()=>{
 for(const status of [null,undefined,false,0,'CLOSED','read_only'])
  assert.deepEqual(groupReadOnlyComposer242(status,OFFLINE_CHAT_NOTICE225),
    {text:'',retryable:false});
});
test('v242 only expected temporary notices permit retry',()=>{
 assert.equal(groupReadOnlyComposer242('READ_ONLY',OFFLINE_CHAT_NOTICE225).retryable,true);
 assert.equal(groupReadOnlyComposer242('READ_ONLY',RECHECK_CHAT_NOTICE227).retryable,true);
 assert.equal(groupReadOnlyComposer242('READ_ONLY','User left').retryable,false);
});
test('v242 shared group bubble shows truthful status in its disabled composer',()=>{
 assert.ok(chat.includes('const composerRecovery242=groupReadOnlyComposer242('));
 assert.ok(chat.includes('{composerRecovery242.text}'));
 assert.ok(chat.includes('accessibilityLiveRegion="polite"'));
 assert.ok(chat.includes("const writable = chat.status === 'ACTIVE';"));
});
test('v242 retry is accessible on foreground Explore, not automatic send',()=>{
 assert.ok(chat.includes('accessibilityLabel="Retry group chat connection"'));
 assert.ok(chat.includes('composerRecovery242.retryable&&!!onRetryChat&&isForeground'));
 assert.ok(chat.includes('onPress={onRetryChat}'));
 assert.ok(chat.includes('minHeight:44,minWidth:180'));
});
test('v242 Explore retry invalidates previous write authority immediately',()=>{
 const start=app.indexOf('onRetryChat={()=>{');
 const end=app.indexOf('initialMembersOpen67={chatMembersIntent67}',start);
 assert.ok(start>0&&end>start);
 const block=app.slice(start,end);
 assert.ok(block.includes('verifiedGroupHistoryRevision229.current=null;'));
 assert.ok(block.includes('setChat(previous=>pauseGroupChatUntilVerified227(previous));'));
 assert.ok(block.includes('setChatRetryTick242(value=>value+1);'));
 assert.ok(!block.includes('setMessages('));
 assert.ok(!block.includes('api('));
});
test('v242 retry reruns existing authenticated access and history refresh',()=>{
 const refresh=app.slice(app.indexOf('  // Poll the displayed activity so hardware'),
   app.indexOf('  function clearLiveAccount()'));
 assert.ok(refresh.includes('const access = await api<Chat>('));
 assert.ok(refresh.includes('const rows = await api<Message[]>'));
 assert.ok(refresh.includes('verifiedGroupHistoryRevision229.current=historyRevision226;'));
 assert.ok(refresh.includes('[token, selected?.id, screen, chatOpen, isForeground, chatRetryTick242]'));
});
test('v242 retry guard never acts on another activity or signed-out session',()=>{
 const code=app.slice(app.indexOf('onRetryChat={()=>{'),
   app.indexOf('initialMembersOpen67={chatMembersIntent67}'));
 assert.ok(code.includes('!token||!userId||!selected||!chatOpen||!isForeground'));
 assert.ok(code.includes('selectedEventId.current!==selected.id'));
});
test('v242 My Events existing retry flow remains reachable without new permissions',()=>{
 assert.ok(joined.includes('accessibilityLabel="Retry chat connection"'));
 assert.ok(joined.includes('setRetryRequest118(value => value + 1)'));
 assert.ok(joined.includes("onSend={send} onReact={react}"));
 assert.ok(!joined.includes('onRetryChat='));
});
test('v242 stays a pure presentational helper and all touched sources parse',()=>{
 for(const forbidden of ['fetch(', 'api(', 'setTimeout(', 'SecureStore', 'AsyncStorage'])
  assert.ok(!helper.includes(forbidden),forbidden);
 for(const [name,src,kind] of [
  ['groupReadOnlyComposer242.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
