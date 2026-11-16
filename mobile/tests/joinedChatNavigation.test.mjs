import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const joined = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const mainChat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');

test('My Events has a direct chat button and a separate event-details option', () => {
  const listStart = app.indexOf("{token && screen === 'joined' &&");
  const listEnd = app.indexOf("{token && screen === 'profile' &&");
  assert.ok(listStart >= 0 && listEnd > listStart);
  const list = app.slice(listStart, listEnd);
  assert.ok(list.includes('title="Open chat"'));
  assert.ok(list.includes('setJoinedChatActivity(p.activity!)'));
  assert.ok(list.includes('title="Event details"'));
  assert.ok(list.includes("setScreen('explore')"), 'event details still available');
  const directButton = list.slice(list.indexOf('title="Open chat"'), list.indexOf('title="Event details"'));
  assert.ok(!directButton.includes("setScreen('explore')"),
    'opening chat must never navigate to Explore');
  assert.ok(list.includes('p.left_at === null'), 'do not offer chat for a left event');
  assert.ok(list.includes('disabled={!userId || busy}'), 'wait for the authenticated user');
});

test('joined chat owns its screen and Back returns to My Events, not Explore', () => {
  assert.ok(app.includes("import JoinedChatPanel from './JoinedChatPanel'"));
  assert.ok(app.includes('joinedChatActivity && token && userId'));
  assert.ok(app.includes('<JoinedChatPanel'));
  assert.ok(app.includes('onBack={() => setJoinedChatActivity(null)}'));
  assert.ok(app.includes("setJoinedChatActivity(null)"), 'sign out/new login must clear direct chat');
  assert.ok(app.includes('key={userId + \':\' + joinedChatActivity.id}'));
  assert.ok(joined.includes('<ChatScreen'));
  assert.ok(mainChat.includes('onBack: () => void'));
});

test('direct chat fetches the existing server-authorized access and messages', () => {
  assert.ok(joined.includes('`/activities/${activity.id}/chat-access`'));
  assert.ok(joined.includes('`/activities/${activity.id}/messages`'));
  assert.ok(joined.includes('request<ChatAccess>'));
  assert.ok(joined.includes('request<ChatMessage[]>'));
  assert.ok(joined.includes('setChat(null)'));
  assert.ok(joined.includes('setMessages([])'));
  assert.ok(joined.includes('const interval = setInterval(() => { void refresh(); }, 2000)'));
  assert.ok(joined.includes('return () => { active = false; clearInterval(interval); }'));
  assert.ok(joined.includes("chat.status !== 'ACTIVE'"), 'do not send to a read-only chat');
});

test('directly opened chat preserves unread/read-position behavior', () => {
  assert.ok(joined.includes('if (!chat || !isForeground) return;'));
  assert.ok(joined.includes('messages.filter(message => message.sender_id !== userId)'));
  assert.ok(joined.includes('onIncomingRead(activity.id, latest)'));
  assert.ok(app.includes('readTracker.current.markRead(userId, activityId, newestIncomingAt)'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
});
