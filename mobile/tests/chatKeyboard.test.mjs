import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const joined = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');

test('multiline chat composer has a Send key that submits and closes the iPhone keyboard', () => {
  const composerInput = chat.slice(chat.indexOf('style={styles.messageInput}'),
    chat.indexOf('accessibilityLabel="Message your group"') + 180);
  assert.ok(composerInput.includes('multiline'), 'keep long messages editable');
  assert.ok(composerInput.includes('returnKeyType="send"'));
  assert.ok(composerInput.includes('submitBehavior="blurAndSubmit"'),
    'multiline Return must submit, not add a newline');
  assert.ok(composerInput.includes('onSubmitEditing={() => { void sendSelectedReply(); }}'));
});

test('keyboard Send and visible Send button use the same reply-aware action', () => {
  assert.ok(chat.includes('onSubmitEditing={() => { void sendSelectedReply(); }}'));
  assert.ok(chat.includes('onPress={() => void sendSelectedReply()}'));
  assert.ok(chat.includes('const sent = await onSend(replyTo?.id)'));
  assert.ok(chat.includes('if (busy || !writable || !draft.trim()) return;'));
  assert.ok(chat.includes("disabled={busy || !draft.trim()}"));
});

test('successful sending dismisses keyboard; failed sending leaves draft recoverable', () => {
  const start = chat.indexOf('async function sendSelectedReply()');
  const end = chat.indexOf('async function reactToMessage(', start);
  const send = chat.slice(start, end);
  assert.ok(send.includes('if (sent) {'));
  assert.ok(send.includes('Keyboard.dismiss()'));
  assert.ok(send.indexOf('Keyboard.dismiss()') > send.indexOf('if (sent) {'),
    'dismiss only following a confirmed send');
  assert.ok(send.includes('setReplyTo(null)'));
  assert.ok(send.includes('setMediaPanel(null)'));
});

test('chat stays keyboard aware for both full-screen navigation paths', () => {
  assert.ok(chat.includes("behavior={Platform.OS === 'ios' ? 'padding' : undefined}"));
  assert.ok(chat.includes('keyboardShouldPersistTaps="handled"'));
  assert.ok(app.includes('? <ChatScreen'));
  assert.ok(joined.includes('<ChatScreen'));
  assert.ok(app.includes('onSend={sendChatMessage}'));
  assert.ok(joined.includes('onDraftChange={setDraft} onSend={send}'));
  assert.ok(chat.includes('accessibilityLabel="Send message"'));
});
