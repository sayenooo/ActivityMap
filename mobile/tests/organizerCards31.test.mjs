import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { organizerCardState, organizerUnreadLabel } from '../organizerCardUI.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const event = (changes = {}) => ({
  status: 'ACTIVE',
  start_at: '2026-11-18T09:00:00Z',
  end_at: '2026-11-18T11:00:00Z',
  ...changes,
});

test('card states correctly describe upcoming, happening, and ended ACTIVE events', () => {
  assert.deepEqual(organizerCardState(event(), now), { label: 'Upcoming', kind: 'upcoming' });
  assert.deepEqual(organizerCardState(event({ start_at: '2026-11-17T11:00:00Z',
    end_at: '2026-11-17T13:00:00Z' }), now), { label: 'Happening now', kind: 'ongoing' });
  assert.deepEqual(organizerCardState(event({ start_at: '2026-11-17T10:00:00Z',
    end_at: '2026-11-17T12:00:00Z' }), now), { label: 'Ended', kind: 'ended' });
});

test('cancelled and completed states take precedence over event time', () => {
  assert.deepEqual(organizerCardState(event({status:'CANCELLED'}), now),
    { label:'Cancelled', kind:'cancelled' });
  assert.deepEqual(organizerCardState(event({status:'COMPLETED'}), now),
    { label:'Completed', kind:'completed' });
});

test('malformed intervals are never labeled as future activities', () => {
  for (const input of [
    event({start_at:'bad'}), event({end_at:'bad'}),
    event({start_at:'2026-11-19T09:00:00Z',end_at:'2026-11-18T11:00:00Z'}),
  ]) {
    assert.deepEqual(organizerCardState(input,now),
      { label: 'Date unavailable', kind: 'unavailable' });
  }
  assert.deepEqual(organizerCardState(event(),Number.NaN),
    { label: 'Date unavailable', kind: 'unavailable' });
});

test('unread count labels never invent a message count or overflow', () => {
  assert.equal(organizerUnreadLabel(undefined), null);
  assert.equal(organizerUnreadLabel(null), null);
  assert.equal(organizerUnreadLabel(0), null);
  assert.equal(organizerUnreadLabel(-1), null);
  assert.equal(organizerUnreadLabel(Number.NaN), null);
  assert.equal(organizerUnreadLabel(Number.POSITIVE_INFINITY), null);
  assert.equal(organizerUnreadLabel(0.7), null);
  assert.equal(organizerUnreadLabel(1), '1 new');
  assert.equal(organizerUnreadLabel(99), '99 new');
  assert.equal(organizerUnreadLabel(100), '99+ new');
});

test('Organizer Cards 31.0 uses compact native buttons and accurate status badges', () => {
  const organizer = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');
  const launcher = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1', import.meta.url), 'utf8');
  const part = organizer.slice(organizer.indexOf('    {displayedOrganized.map(activity =>'),
    organizer.indexOf('    {displayedOrganized.length < matchingOrganized.length'));
  assert.ok(organizer.includes('Organizer Cards v31.0'));
  assert.ok(part.includes('organizerCardState(activity, clock)'));
  assert.ok(part.includes('organizerUnreadLabel(unreadByActivity[activity.id])'));
  assert.ok(part.includes('numberOfLines={2}'));
  assert.ok(part.includes('numberOfLines={1}'));
  assert.ok(part.includes('styles.organizedCardTop'));
  assert.ok(part.includes('styles.organizedCardActions'));
  assert.ok(part.includes('accessibilityRole="button" accessibilityLabel={`Manage ${activity.title}`}'));
  assert.ok(part.includes('onPress={() => { onManagementOpen?.(); void showDetails(activity); }}'));
  assert.ok(part.includes('onPress={() => startEditingActivity(activity)}'));
  assert.ok(part.includes('onPress={() => onOpenMessages(activity)}'));
  assert.ok(part.includes('disabled={busy}'));
  assert.ok(part.includes("activity.status === 'ACTIVE'"));
  assert.ok(part.includes('onOpenMessages && canOpenOrganizerChat(activity, clock)'));
  assert.ok(!part.includes('<Button title="Manage"'));
  assert.ok(launcher.includes("$expectedOrganizerCardsMarker = 'Organizer Cards v31.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER CARDS'));
});

test('Manage still opens above list and no backend, permissions or dependencies change', () => {
  const organizer = readFileSync(new URL('../OrganizerPanel.tsx', import.meta.url), 'utf8');
  const helper = readFileSync(new URL('../organizerCardUI.ts', import.meta.url), 'utf8');
  assert.ok(organizer.indexOf('{selected && <View style={styles.editor}>') <
    organizer.indexOf('<Text style={styles.heading}>My organized events</Text>'));
  assert.ok(organizer.includes("request<ManagedActivity[]>('/me/organized', token)"));
  assert.ok(organizer.includes("request<Attendee[]>('/activities/' + activity.id + '/attendance', token)"));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
});
