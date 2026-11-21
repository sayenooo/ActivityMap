import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../MyEventsPanel.tsx', import.meta.url), 'utf8');
const helper = readFileSync(new URL('../myEvents.ts', import.meta.url), 'utf8');

test('My Events is a dedicated Upcoming/Past panel, not a second embedded chat', () => {
  assert.ok(app.includes("import MyEventsPanel from './MyEventsPanel'"));
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel"));
  assert.ok(panel.includes("groupMyEvents(participations, now)"));
  assert.ok(panel.includes("useState<MyEventsFilter>('upcoming')"));
  assert.ok(panel.includes("accessibilityLabel={`${title} events`}"));
  assert.ok(panel.includes('accessibilityState={{ selected: filter === key }}'));
  assert.ok(!panel.includes('<ScrollView'), 'parent app retains control of scrolling');
});

test('cards use only actual account membership data, schedule and check-in status', () => {
  assert.ok(panel.includes('displayEventTime(activity.start_at)'));
  assert.ok(panel.includes('myEventStatus(activity, now)'));
  assert.ok(panel.includes('p.attendance_status === \'CHECKED_IN\''));
  assert.ok(panel.includes('{activity.location_name}'));
  assert.ok(panel.includes('unreadCounts[p.activity_id]'));
  assert.ok(panel.includes("checkedIn ? '✓ Checked in' : '✓ Joined'"));
  assert.ok(panel.includes('filter === \'upcoming\''));
  assert.ok(helper.includes("participation.left_at !== null"));
});

test('actions go directly to chat or existing details with original tab navigation', () => {
  assert.ok(panel.includes("accessibilityLabel={`Open chat: ${activity.title}`}"));
  assert.ok(panel.includes("accessibilityLabel={`Event details: ${activity.title}`}"));
  assert.ok(panel.includes('onPress={() => onOpenChat(p)} disabled={busy}'));
  assert.ok(panel.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(app.includes("setJoinedChatOrigin('joined'); setJoinedChatActivity(p.activity);"));
  assert.ok(app.includes("openActivityDetails(p.activity, 'joined'); setScreen('explore');"));
  assert.ok(app.includes("onBack={() => setJoinedChatActivity(null)}"));
  assert.ok(app.includes("detailsOrigin === 'joined' ? 'Back to My Events'"));
  assert.ok(panel.includes('canOpenMyEventChat(p, now)'));
  assert.ok(app.includes('chatEnabled={!!userId}'));
});

test('refresh and empty state never fabricate events or modify the server', () => {
  assert.ok(panel.includes('No upcoming activities'));
  assert.ok(panel.includes('No past activities yet'));
  assert.ok(panel.includes('accessibilityLabel="Explore activities"'));
  assert.ok(app.includes('onRefresh={() => void action(async () => { await loadMine(); })}'));
  assert.ok(app.includes("onBrowse={() => { setSelected(null); setScreen('explore'); }}"));
  assert.ok(app.includes("api<Participation[]>('/me/activities', token)"));
  assert.ok(!panel.includes('fetch('));
  assert.ok(!panel.includes('axios'));
  assert.ok(!helper.includes('fetch('));
});
