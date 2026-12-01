import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const chat=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx',import.meta.url),'utf8');
test('one visible Send control and multiline keyboard Return instead of duplicate Send',()=>{
 const start=chat.indexOf('style={[styles.messageInput,inputFocused135&&styles.inputFocused135]}');
 const end=chat.indexOf('accessibilityLabel="Message your group"',start);
 assert.ok(start>=0&&end>start,'v135 group composer must remain visible');
 const composer=chat.slice(start,end+160);
 assert.ok(composer.includes('multiline'));
 assert.ok(composer.includes('returnKeyType="default"'));
 assert.ok(composer.includes('submitBehavior="newline"'));
 assert.ok(!composer.includes('onSubmitEditing='));
 assert.ok(chat.includes('accessibilityLabel="Send message"'));
 assert.ok(chat.includes('onPress={sendSelectedReply}'));
});
test('Send keeps focus and clears input optimistically before the network resolves',()=>{
 const send=chat.slice(chat.indexOf('function sendSelectedReply()'),chat.indexOf('async function reactToMessage('));
 assert.ok(send.includes("onDraftChange('')"));
 assert.ok(send.includes('setOutbox(previous => [...activeGroupPending202(previous,sendOwner202.current),'));
 assert.ok(send.includes('onSend(content, replyToId)'));
 assert.ok(!send.includes('Keyboard.dismiss()'));
 assert.ok(!send.includes('.blur('));
});
test('real reply targets and network errors are preserved in both chat entry points',()=>{
 assert.ok(app.includes('onSend={sendChatMessage}'));
 assert.ok(joined.includes('onDraftChange={setDraft}'));
 assert.ok(joined.includes('onSend={send} onReact={react}'));
 assert.ok(chat.includes('replyTo?.id'));
 assert.ok(chat.includes('reply_to_id: replyToId'));
 assert.match(chat,/accessibilityLabel=\{failedAction272==='copy'\s*\?'Copy unsent message':'Restore unsent message'\}/);
 assert.ok(chat.includes('canRestoreFailedDraft272({'));
 assert.ok(chat.includes('Not confirmed. Check the chat before sending again.'));
});
test('chat keeps the measured iPhone keyboard inset and safe chat visibility',()=>{
 assert.ok(chat.includes('ref={chatRootRef} onLayout={remeasureKeyboardOnLayout}'));
 assert.ok(chat.includes('keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'));
 assert.ok(chat.includes('keyboardShouldPersistTaps="handled"'));
 assert.ok(chat.includes('nearBottom.current) list.current?.scrollToEnd({ animated: false })'));
});