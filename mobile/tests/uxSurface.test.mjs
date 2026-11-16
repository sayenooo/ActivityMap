import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const organizer = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');
const chat = readFileSync(new URL('../ChatScreen.tsx', import.meta.url), 'utf8');
const myEvents = readFileSync(new URL('../MyEventsPanel.tsx', import.meta.url), 'utf8');

test('group chat has its own phone-first screen instead of a nested event scroll view', () => {
  assert.ok(app.includes('<ChatScreen'), 'open the separate messenger screen');
  assert.ok(myEvents.includes('accessibilityLabel={`Open chat: ${activity.title}`}'),
    'My Events keeps a direct chat entry button');
  assert.ok(myEvents.includes('onPress={() => onOpenChat(p)} disabled={busy}'),
    'direct chat entry calls the parent, not Explore');
  assert.ok(app.includes('setChatOpen(false)'), 'support returning to activity');
  assert.ok(chat.includes('<FlatList'), 'use an efficient scrolling message list');
  assert.ok(chat.includes('ref={chatRootRef} onLayout={remeasureKeyboardOnLayout}'),
    'keep the keyboard-aware chat root measurable');
  assert.ok(chat.includes('paddingBottom: keyboardInset'),
    'raise the chat composer by the on-screen keyboard overlap');
  assert.ok(chat.includes("styles.ownBubble"), 'style own and other messages separately');
  assert.ok(chat.includes('onContentSizeChange'), 'scroll to latest messages when near bottom');
  assert.ok(chat.includes("chat.status === 'ACTIVE'"), 'honor server read-only state');
  assert.ok(chat.includes('displayMessageTime'), 'show short local timestamps');
  assert.ok(!app.includes('Participant chat'), 'do not nest the entire conversation in the event details');
});

test('event editor uses local date/time fields while retaining validated ISO API payloads', () => {
  assert.ok(organizer.includes("renderTimeInput('startAt', 'Starts')"));
  assert.ok(organizer.includes("renderTimeInput('endAt', 'Ends')"));
  assert.ok(organizer.includes('resolveLocalTime(timeInputs.startAt'), 'convert only on Save');
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'), 'reuse API business rules');
  assert.ok(organizer.includes('toggleAttendance'), 'synchronize default check-in window');
  assert.ok(!organizer.includes('Starts (ISO 8601)'));
  assert.ok(!organizer.includes('Ends (ISO 8601)'));
  assert.ok(app.includes('displayEventTime'), 'show readable event time in discovery');
});
