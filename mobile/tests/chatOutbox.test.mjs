import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visibleChatMessages, pruneConfirmedOutbox } from '../chatOutbox.ts';
import { readFileSync } from 'node:fs';

const chat=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx',import.meta.url),'utf8');
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');

test('three rapid sends show immediately without waiting for the server',()=>{
 const local=['a','b','c'].map(id=>({id:'local-'+id,content:id}));
 assert.deepEqual(visibleChatMessages([],local).map(x=>x.content), ['a','b','c']);
});

test('successful POST response removes the corresponding optimistic duplicate',()=>{
 const server=[{id:'uuid-1',content:'a'}];
 const local=[{id:'local-1',content:'a',savedId:'uuid-1'},
   {id:'local-2',content:'b'}];
 assert.deepEqual(visibleChatMessages(server,local).map(x=>x.id),['uuid-1','local-2']);
 assert.deepEqual(pruneConfirmedOutbox(local,server).map(x=>x.id),['local-2']);
 assert.equal(local.length,2);
});

test('messages sent out of order reconcile using server IDs and never content guesses',()=>{
 const pending=[{id:'local-1',content:'same',savedId:'uuid-1'},
   {id:'local-2',content:'same',savedId:'uuid-2'},
   {id:'local-3',content:'same',delivery:'failed'}];
 const server=[{id:'uuid-2',content:'same'}];
 assert.deepEqual(visibleChatMessages(server,pending).map(x=>x.id),
   ['uuid-2','local-1','local-3']);
 assert.deepEqual(pruneConfirmedOutbox(pending,server).map(x=>x.id),
   ['local-1','local-3']);
});

test('unconfirmed failures remain visible and require deliberate draft restoration',()=>{
 const pending=[{id:'local-4',content:'unconfirmed',delivery:'failed'}];
 assert.deepEqual(pruneConfirmedOutbox(pending,[]),pending);
 assert.match(chat,/accessibilityLabel=\{failedAction272==='copy'\s*\?'Copy unsent message':'Restore unsent message'\}/);
 assert.ok(chat.includes("const failedAction272=failedGroupAction201(recoverDraft243,failedReplyReady238)==='restore'&&"));
 assert.ok(chat.includes('canRestoreFailedDraft272({'));
 assert.ok(chat.includes("failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'"));
 assert.ok(chat.includes("Clipboard.setStringAsync(item.content,{android:{isSensitive:true}})"));
 assert.ok(chat.includes('onDraftChange(item.content)'));
 assert.ok(!chat.includes('setTimeout(() => { void onSend'));
});

test('one on-screen send captures exact text and reply IDs without quote fallbacks',()=>{
 assert.ok(chat.includes('submitBehavior="newline"'));
 assert.ok(!chat.includes('onSubmitEditing={() => { void sendSelectedReply(); }}'));
 assert.ok(chat.includes('onPress={sendSelectedReply}'));
 assert.ok(chat.includes('onSend(content, replyToId)'));
 assert.ok(chat.includes('if(shouldClearConfirmedDraft130(submittedDraft243,latestGroupDraft243.current)&&'));
 assert.ok(chat.includes('groupDraftIntentCurrent244(submittedDraftEpoch244,draftIntentEpoch244.current)'));
 assert.ok(app.includes('replyToId ? { content: text, reply_to_id: replyToId }'));
 assert.ok(joined.includes('replyToId ? { content: text, reply_to_id: replyToId }'));
 assert.ok(!app.includes('legacyQuotedReplyContent'));
 assert.ok(!joined.includes('legacyQuotedReplyContent'));
});

test('both chats append POST responses immediately without waiting for GET polling',()=>{
 assert.ok(app.includes('const saved = await api<Message>'));
 assert.ok(joined.includes('const saved = await request<ChatMessage>'));
 assert.ok(app.includes('setMessages(previous => previous.some(message => message.id === saved.id)'));
 assert.ok(joined.includes('setMessages(previous => previous.some(message => message.id === saved.id)'));
 assert.ok(!app.includes('actionInFlight.current) return false;\n    const text = (media ?? draft)'));
 assert.ok(!joined.includes('sendInFlight.current'));
});
