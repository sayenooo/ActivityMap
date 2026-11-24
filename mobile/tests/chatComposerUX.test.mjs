import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatKeyboardOverlap } from '../chatKeyboardLayout.ts';
import { readFileSync } from 'node:fs';

const chat=readFileSync(new URL('../ChatScreen.tsx', import.meta.url),'utf8');
const app=readFileSync(new URL('../App.tsx', import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url),'utf8');

test('chat composer rises by the actual iPhone keyboard overlap, not fixed screen height',()=>{
  assert.equal(chatKeyboardOverlap(50, 700, 530), 220);
  assert.equal(chatKeyboardOverlap(60, 650, 480), 230);
  assert.equal(chatKeyboardOverlap(40, 720, 760), 0);
});

test('chat layout does not double-offset when the OS already resized the chat window',()=>{
  assert.equal(chatKeyboardOverlap(40, 490, 530), 0);
  assert.equal(chatKeyboardOverlap(40, 480, 530), 0);
  assert.equal(chatKeyboardOverlap(60, 100, 160), 0);
});

test('keyboard overlap clamps invalid, floating and beyond-screen values safely',()=>{
  assert.equal(chatKeyboardOverlap(50, 400, 20), 400);
  assert.equal(chatKeyboardOverlap(50, 400, 700), 0);
  assert.equal(chatKeyboardOverlap(50, -1, 200), 0);
  assert.equal(chatKeyboardOverlap(NaN, 400, 200), 0);
  assert.equal(chatKeyboardOverlap(50, 400, Infinity), 0);
});

test('iOS listens to keyboard frame changes and measures root in screen coordinates',()=>{
  assert.ok(chat.includes("Keyboard.addListener('keyboardWillChangeFrame'"));
  assert.ok(chat.includes("Keyboard.addListener('keyboardDidShow'"));
  assert.ok(chat.includes("Keyboard.addListener('keyboardWillHide'"));
  assert.ok(chat.includes("Keyboard.addListener('keyboardDidHide'"));
  assert.ok(chat.includes('chatRootRef.current?.measureInWindow'));
  assert.ok(chat.includes('setKeyboardInset(chatKeyboardOverlap(y, height, top))'));
  assert.ok(chat.includes('keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'));
  assert.ok(chat.includes('changed.remove(); shown.remove(); hiding.remove(); hidden.remove()'));
});

test('Send key keeps focus and visible Send button uses the same action',()=>{
  assert.ok(chat.includes('returnKeyType="default"'));
  assert.ok(chat.includes('submitBehavior="newline"'));
  assert.ok(!chat.includes('onSubmitEditing={() => { void sendSelectedReply(); }}'));
  assert.ok(chat.includes('onPress={sendSelectedReply}'));
  const send=chat.slice(chat.indexOf('function sendSelectedReply()'),
    chat.indexOf('async function reactToMessage('));
  assert.ok(send.includes('onSend(content, replyToId)'));
  assert.ok(send.includes('setHiddenSubmittedDraft243(submittedDraft243)'));
  assert.ok(!send.includes('Keyboard.dismiss('), 'sending must not close the keyboard');
  assert.ok(!send.includes('.blur('), 'sending must not blur the text field');
  assert.ok(send.includes('submitGuard.current === content) return;'));
  assert.ok(send.includes('submitGuard.current = content;'), 'same-frame double taps are suppressed');
});

test('single chat implementation covers activity details, My Events and Chats inbox',()=>{
  assert.ok(app.includes('? <ChatScreen'));
  assert.ok(app.includes('onSend={sendChatMessage}'));
  assert.ok(joined.includes('<ChatScreen'));
  assert.ok(joined.includes('onDraftChange={setDraft}'));
  assert.ok(joined.includes('draftReady250={draftReady250} draftError250={draftError250}'));
  assert.ok(joined.includes('onRetryDraft250={retryDraft250}'));
  assert.ok(joined.includes('onSend={send} onReact={react}'));
  assert.ok(chat.includes('keyboardShouldPersistTaps="handled"'));
});

test('incoming and newly composed messages stay visible as iOS resizes the chat area',()=>{
  assert.ok(chat.includes('onContentSizeChange={(_width,height) => {'));
  assert.ok(chat.includes('contentHeightChanged138(lastContentHeight138.current,height)'));
  assert.ok(chat.includes('onLayout={() => {'));
  assert.ok(chat.includes('nearBottom.current) list.current?.scrollToEnd({ animated: false })'));
  assert.ok(chat.includes('onScrollToIndexFailed={info =>'));
  assert.ok(chat.includes('keyboardDismissMode={Platform.OS === \'ios\' ? \'interactive\' : \'on-drag\'}'));
});

test('React Native View root ref uses ViewInstance under RN 0.88 strict TypeScript',()=>{
  assert.ok(chat.includes("import type { ViewInstance } from 'react-native'"));
  assert.ok(chat.includes('useRef<ViewInstance>(null)'),
    'native ViewInstance exposes measureInWindow under the strict RN API');
  assert.ok(!chat.includes('useRef<View>(null)'),
    'using the View function type as a ref breaks strict TypeScript');
  assert.ok(chat.includes('ref={chatRootRef}'));
  assert.ok(chat.includes('chatRootRef.current?.measureInWindow'),
    'keyboard measurements must call the real native View instance');
});
