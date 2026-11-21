import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const tabs=readFileSync(new URL('../BottomTabs.tsx',import.meta.url),'utf8');
const inbox=readFileSync(new URL('../ChatInboxPanel.tsx',import.meta.url),'utf8');
const joined=readFileSync(new URL('../JoinedChatPanel.tsx',import.meta.url),'utf8');
const myEvents=readFileSync(new URL('../MyEventsPanel.tsx',import.meta.url),'utf8');

test('five tabs expose a proper Chats inbox with total unread',()=>{
  assert.ok(tabs.includes("key: 'chats', title: 'Chats'"));
  assert.ok(tabs.includes("tab.key === 'chats' ? totalUnread"));
  assert.ok(app.includes('totalUnread={combinedUnread}'));
  assert.ok(app.includes('const combinedUnread = allUnread + directUnread;'));
  assert.ok(app.includes('onRead={() => setDirectInboxRefreshTick(value => value + 1)}'));
  assert.ok(app.includes("screen === 'chats' && userId && <UnifiedChatsPanel key={userId}"));
  assert.ok(app.includes("groups={inboxRows} directs={directInboxRows}"));
  assert.ok(app.includes("onOpenGroup={openChatFromInbox}"));
});
test('inbox has search, unread filter and card buttons',()=>{
  assert.ok(inbox.includes('accessibilityLabel="Search group chats"'));
  assert.ok(inbox.includes('filterChatInbox(rows, search, unreadOnly)'));
  assert.ok(inbox.includes('Unread ({unreadChats})'));
  assert.ok(inbox.includes('accessibilityLabel={`Open chat: ${row.activity.title}`}'));
  assert.ok(inbox.includes('onPress={() => onOpen(row)}'));
  assert.ok(inbox.includes('Last incoming message'));
});
test('inbox gets only authenticated user events and polls in foreground',()=>{
  assert.ok(app.includes("api<Activity[]>('/me/organized', token)"));
  assert.ok(app.includes("api<Participation[]>('/me/activities', token)"));
  assert.ok(app.includes("screen !== 'chats') return;"));
  assert.ok(app.includes('const timer = setInterval(() => { void refreshInbox(); }, 30_000)'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(app.includes('buildChatInbox(mine, organizedChats, incomingEvents, unreadCounts, discoveryNow)'));
});
test('every chat Back returns to its originating tab, not Explore',()=>{
  assert.ok(app.includes("setJoinedChatOrigin('chats')"));
  assert.ok(app.includes("setJoinedChatOrigin('joined')"));
  assert.ok(app.includes("setJoinedChatOrigin('organize')"));
  assert.ok(app.includes("joinedChatOrigin === 'chats' ? 'Back to Chats'"));
  assert.ok(app.includes("joinedChatOrigin === 'organize' ? 'Back to Organize'"));
  assert.ok(app.includes('onBack={() => setJoinedChatActivity(null)}'));
  assert.ok(joined.includes('backAccessibilityLabel={backAccessibilityLabel}'));
});
test('organizer and My Events retain existing distinct routes',()=>{
  assert.ok(myEvents.includes('Open chat'));
  assert.ok(myEvents.includes('Event details'));
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel"));
  assert.ok(app.includes("setJoinedChatOrigin('joined')"));
  assert.ok(app.includes('onOpenMessages={activity =>'));
  assert.ok(app.includes('setJoinedChatActivity(activity)'));
});

test('unread notification banner opens chat directly instead of Explore',()=>{
  const start = app.indexOf('accessibilityLabel="View new group messages"');
  const end = app.indexOf('</Pressable>', start);
  assert.ok(start >= 0 && end > start);
  const banner = app.slice(start,end);
  assert.ok(banner.includes("setJoinedChatOrigin('chats')"));
  assert.ok(banner.includes("setJoinedChatActivity(activity)"));
  assert.ok(!banner.includes("setScreen('explore')"));
});
