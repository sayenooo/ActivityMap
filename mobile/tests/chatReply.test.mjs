import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const joined = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('../../backend/app/main.py', import.meta.url), 'utf8');
const models = readFileSync(new URL('../../backend/app/schemas.py', import.meta.url), 'utf8');
const sql = readFileSync(new URL('../../database/updates/20261117_chat_replies.sql', import.meta.url), 'utf8');

test('quoted replies have explicit selection, preview, cancel, and source-id display', () => {
  assert.ok(chat.includes('reply_to_id?: string | null'));
  // Header copy now emphasizes Edit/Delete, while swipe-to-reply still
  // works through the touch gesture. Test the behavior, not the label.
  assert.ok(chat.includes('const touchStart = useRef<{ x: number; y: number } | null>(null)'));
  assert.ok(chat.includes('onTouchStart={event => {'));
  assert.ok(chat.includes('onTouchEnd={event => {'));
  assert.ok(chat.includes("if(gesture==='reply'){"));
  assert.ok(chat.includes('setReplyTo(item); setActionMessage(null);'));
  assert.ok(chat.includes('swipeHandled.current=true;'));
  assert.ok(chat.includes('Reply to selected message'));
  assert.ok(chat.includes("onLongPress={event => {"));
  assert.ok(chat.includes("if(!item.id.startsWith('local-')){"));
  assert.ok(chat.includes("longPressHandled.current=true;"));
  assert.ok(chat.includes('Cancel reply'));
  assert.ok(chat.includes('messagesById.get(item.reply_to_id)'));
  assert.ok(chat.includes('onSend(content, replyToId)'));
  assert.ok(chat.includes('reply_to_id: replyToId'));
  const sendAction = chat.slice(chat.indexOf('function sendSelectedReply()'),
    chat.indexOf('async function reactToMessage('));
  assert.ok(sendAction.includes('setReplyTo(null)'));
  assert.ok(sendAction.includes('setHiddenSubmittedDraft243(submittedDraft243)'), 'reply composer hides immediately without erasing the encrypted draft');
  assert.ok(sendAction.includes('delivery: \'failed\''), 'failed replies are visible rather than converted');
  assert.ok(chat.includes('Original message unavailable'));
});

test('both chat entry points send only chosen target and preserve ordinary messages', () => {
  assert.ok(joined.includes('replyToId ? { content: text, reply_to_id: replyToId } : { content: text }'));
  assert.ok(app.includes('replyToId ? { content: text, reply_to_id: replyToId } : { content: text }'));
  assert.ok(joined.includes('return false;'));
  assert.ok(joined.includes('return true;'));
  assert.ok(app.includes('return saved;'));
});

test('nicknames refresh from authorized member directory, without changing persisted history', () => {
  assert.ok(chat.includes('currentNames[message.sender_id] || message.sender_name?.trim()'));
  assert.ok(chat.includes('const loadMembers = memberLoader.current;'));
  assert.ok(chat.includes('const rows = await loadMembers();'));
  assert.ok(chat.includes('setInterval(() => { void refreshNames(); }, 20_000)'));
  assert.ok(chat.includes('getSenderName(item)'));
  assert.ok(!chat.includes('item.sender_name?.trim() || \'Participant\''));
});

test('server enforces same chat, permissions and compatibility with older send clients', () => {
  assert.ok(models.includes('reply_to_id: UUID | None = None'));
  assert.ok(api.includes("rpc('send_message_reply'"));
  assert.ok(api.includes("return rpc('send_message',"));
  assert.ok(sql.includes('private.chat_readable(p_activity_id)'));
  assert.ok(sql.includes('and chat_id = v_chat_id'));
  assert.ok(sql.includes('reply target is not in this chat'));
  assert.ok(sql.includes('on delete set null'));
  assert.ok(sql.includes('revoke all on function public.send_message_reply'));
});
