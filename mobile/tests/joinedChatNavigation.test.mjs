import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const joined = readFileSync(new URL('../JoinedChatPanel.tsx', import.meta.url), 'utf8');
const mainChat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const myEventsPanel = readFileSync(new URL('../MyEventsPanel.tsx', import.meta.url), 'utf8');

test('My Events has a direct chat button and separate event-details action', () => {
  const listStart = app.indexOf("{token && screen === 'joined' && <MyEventsPanel");
  const listEnd = app.indexOf("{token && screen === 'profile' &&");
  assert.ok(listStart >= 0 && listEnd > listStart);
  const list = app.slice(listStart, listEnd);
  assert.ok(list.includes("setJoinedChatActivity(p.activity)"));
  assert.ok(list.includes("setJoinedChatOrigin('joined')"));
  assert.ok(list.includes("openActivityDetails(p.activity, 'joined')"));
  assert.ok(list.includes("setScreen('explore')"), 'event details still available');
  const directAction = list.slice(list.indexOf('onOpenChat={p =>'), list.indexOf('onOpenDetails={p =>'));
  assert.ok(!directAction.includes("setScreen('explore')"), 'opening chat must never navigate to Explore');
  assert.ok(directAction.includes('p.left_at !== null'), 'do not offer chat for a left event');
  assert.ok(list.includes('chatEnabled={!!userId}'), 'wait for verified identity');
  assert.ok(myEventsPanel.includes('canOpenMyEventChat(p, now)'), 'respect the chat closure window');
  assert.ok(myEventsPanel.includes('Open chat'));
  assert.ok(myEventsPanel.includes('Event details'));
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
  assert.ok(joined.includes('timer118 = setTimeout(() => { void refresh(); }'));
  assert.ok(joined.includes('nextJoinedChatRefresh118(consecutiveFailures118, accessDenied118)'));
  assert.ok(joined.includes('return () => { active = false; if (timer118) clearTimeout(timer118); }'));
  assert.ok(!joined.includes('setInterval(() => { void refresh(); }, 2000)'));
  const send=joined.slice(joined.indexOf('async function send(content:'),
    joined.indexOf('async function editMessage('));
  assert.ok(send.includes('if(!text||!joinedWritesVerified230())'),
    'Send/Reply must use the currently verified owner and history permission');
  assert.ok(joined.includes('return canWriteJoinedChat230({'),
    'centralized authorization must include current revisions');
});

test('directly opened chat preserves unread/read-position behavior', () => {
  assert.ok(joined.includes('if (!chat || !isForeground ||\n      !currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)) return;'));
  assert.ok(joined.includes('messages.filter(message => message.sender_id !== userId)'));
  assert.ok(joined.includes('onIncomingRead(activity.id, latest)'));
  assert.ok(app.includes('readTracker.current.markRead(userId, activityId, newestIncomingAt)'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
});

test('My Events write handlers all require the verified chat session', () => {
  const boundaries=[
    ['async function send(content:','async function editMessage('],
    ['async function editMessage(','async function deleteMessage('],
    ['async function deleteMessage(','async function sendUploadedMedia('],
    ['async function sendUploadedMedia(','async function sendMedia('],
    ['async function sendMedia(','async function react('],
    ['async function react(','const verifiedChat118 ='],
  ];
  for(const [from,to] of boundaries){
    const start=joined.indexOf(from),end=joined.indexOf(to,start);
    assert.ok(start>=0&&end>start,'missing chat action: '+from);
    assert.ok(joined.slice(start,end).includes('joinedWritesVerified230()'),
      'chat mutation must respect verified access: '+from);
  }
});
