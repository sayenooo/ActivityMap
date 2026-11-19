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
  assert.ok(app.includes('nextNotificationPollDelay117(failures117)'));
  assert.ok(app.includes('nextTimer117 = setTimeout(() => { void poll(); }'));
  assert.ok(app.includes('verifiedIncomingNotifications117(rows)'));
  assert.ok(app.includes('clearTimeout(nextTimer117)'));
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

test('organizer unread label closes safely before compact card actions', () => {
  // Organizer Cards v31.0 replaced the old "unread group messages" text:
  // the authorized unread counter is normalized once per card and displayed
  // only when positive. Check the new JSX structure rather than legacy copy.
  const start = organizer.indexOf('    {displayedOrganized.map(activity =>');
  const end = organizer.indexOf('    {displayedOrganized.length < matchingOrganized.length');
  assert.ok(start >= 0 && end > start, 'compact organizer card list must exist');
  const cards = organizer.slice(start, end);
  assert.ok(cards.includes('organizerUnreadLabel(unreadByActivity[activity.id])'),
    'unread label must derive from the existing authenticated counter');
  assert.match(cards, /\{!!unreadLabel && <Text style=\{styles\.unreadNote\}>\{unreadLabel\} group messages<\/Text>\}/,
    'conditional unread Text must close before the actions View');
  assert.match(cards, /<\/Text>\}\s*<View style=\{styles\.organizedCardActions\}>/,
    'unread Text and conditional must close before the next sibling');
  assert.ok(cards.includes('onOpenMessages && canOpenOrganizerChat(activity, clock) &&'),
    'Messages shortcut should appear during the eligible chat window even with zero unread, if a handler exists');
  assert.ok(cards.includes('onPress={() => onOpenMessages(activity)}'),
    'Messages shortcut must open the selected activity, not a fabricated event');
});

test('organizer unread count cannot display a fake or malformed badge', async () => {
  const { organizerUnreadLabel } = await import('../organizerCardUI.ts');
  assert.equal(organizerUnreadLabel(undefined), null);
  assert.equal(organizerUnreadLabel(0), null);
  assert.equal(organizerUnreadLabel(Number.NaN), null);
  assert.equal(organizerUnreadLabel(-1), null);
  assert.equal(organizerUnreadLabel(4), '4 new');
  assert.equal(organizerUnreadLabel(125), '99+ new');
});
