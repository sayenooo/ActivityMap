import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const organizer=readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
const myEvents=readFileSync(new URL('../MyEventsPanel.tsx',import.meta.url),'utf8');
const tabs=readFileSync(new URL('../BottomTabs.tsx',import.meta.url),'utf8');
const readTracker=readFileSync(new URL('../unreadTracker.ts',import.meta.url),'utf8');

test('unread feed uses authenticated metadata-only API and foreground polling',()=>{
  assert.ok(app.includes("api<IncomingChatEvent[]>('/me/chat-notifications', token)"));
  assert.ok(app.includes("!readMarkers || !isForeground"));
  assert.ok(app.includes("setInterval(() => { void poll(); }, 15_000)"));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(app.includes("setIncomingEvents([])"));
});
test('read markers advance only while the real chat is open',()=>{
  assert.ok(app.includes('if (!chatOpen || !selected || !userId || !readMarkers || !isForeground) return;'));
  assert.ok(app.includes('messages.filter(message => message.sender_id !== userId)'));
  assert.ok(app.includes('readTracker.current.markRead(userId, selected.id, latest)'));
  assert.ok(!readTracker.includes('message.content'), 'never copy private message bodies into storage');
});
test('counts and banners surface on events and organizer tabs',()=>{
  assert.ok(app.includes('unreadByActivity(incomingEvents, readMarkers)'));
  assert.ok(app.includes('joinedUnread={joinedUnread} organizerUnread={organizerUnread}'));
  assert.ok(app.includes('View new group messages'));
  assert.ok(myEvents.includes('unreadCounts[p.activity_id]'));
  assert.ok(app.includes('unreadCounts={unreadCounts}'));
  assert.ok(organizer.includes('unreadByActivity[activity.id]'));
  assert.ok(organizer.includes('View messages'));
  assert.ok(tabs.includes('unreadBadge'));
});

test('organizer unread JSX conditional closes before the next sibling', () => {
  assert.match(organizer, /unread group messages\s*<\/Text>\}/,
    'conditional unread badge must end with </Text>} before event details');
});
