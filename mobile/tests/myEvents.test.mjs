import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupMyEvents, myEventStatus, canOpenMyEventChat } from '../myEvents.ts';

const now = Date.parse('2026-11-17T10:00:00Z');
function event(id, overrides = {}) {
  return {
    id, title: 'Campus activity ' + id, category: 'Sports',
    location_name: 'Sejong campus',
    start_at: '2026-11-18T10:00:00Z', end_at: '2026-11-18T12:00:00Z',
    status: 'ACTIVE', attendance_enabled: false, ...overrides,
  };
}
function participation(activity, overrides = {}) {
  return { activity_id: activity.id, activity, left_at: null, attendance_status: 'JOINED',
    checked_in_at: null, check_in_method: null, ...overrides };
}

test('upcoming includes scheduled and in-progress active events, sorted nearest first', () => {
  const later = participation(event('later', { start_at: '2026-11-20T10:00:00Z',
    end_at: '2026-11-20T11:00:00Z' }));
  const ongoing = participation(event('ongoing', { start_at: '2026-11-17T09:00:00Z',
    end_at: '2026-11-17T11:00:00Z' }));
  const coming = participation(event('coming'));
  const original = [later, coming, ongoing];
  const rows = groupMyEvents(original, now);
  assert.deepEqual(rows.upcoming.map(p => p.activity_id), ['ongoing', 'coming', 'later']);
  assert.deepEqual(original.map(p => p.activity_id), ['later', 'coming', 'ongoing']);
  assert.equal(rows.past.length, 0);
});

test('past includes ended, completed and cancelled events without creating history', () => {
  const events = [
    participation(event('ended', { end_at: '2026-11-16T10:00:00Z' })),
    participation(event('cancelled', { status: 'CANCELLED' })),
    participation(event('completed', { status: 'COMPLETED' })),
    participation(event('invalid', { end_at: 'bad' })),
  ];
  const rows = groupMyEvents(events, now);
  assert.equal(rows.upcoming.length, 0);
  assert.deepEqual(new Set(rows.past.map(p => p.activity_id)),
    new Set(['ended', 'cancelled', 'completed', 'invalid']));
});

test('left or missing memberships are excluded, with stable deduplication', () => {
  const a = participation(event('a'));
  const rows = groupMyEvents([
    a, participation(event('a')), participation(event('b'), {left_at:'2026-11-17T00:00:00Z'}),
    {activity_id:'missing', activity:null, left_at:null, attendance_status:'JOINED'},
  ], now);
  assert.deepEqual(rows.upcoming.map(p => p.activity_id), ['a']);
});

test('status is truthful across cancellation, completion, live and ended', () => {
  assert.equal(myEventStatus(event('cancel', {status:'CANCELLED'}), now), 'Cancelled');
  assert.equal(myEventStatus(event('done', {status:'COMPLETED'}), now), 'Completed');
  assert.equal(myEventStatus(event('ongoing', {start_at:'2026-11-17T09:00:00Z',end_at:'2026-11-17T11:00:00Z'}), now), 'Happening now');
  assert.equal(myEventStatus(event('ended', {end_at:'2026-11-17T10:00:00Z'}), now), 'Ended');
  assert.equal(myEventStatus(event('future'), now), 'Upcoming');
  assert.equal(myEventStatus(event('bad', {end_at:'invalid'}), now), 'Schedule unavailable');
});

test('chat shortcut respects membership and v300 scheduled-end closure', () => {
  const end = Date.parse('2026-11-17T11:00:00Z');
  // The event starts BEFORE its end: the old fixture accidentally started
  // on Nov 18 but ended on Nov 17, and v119 rightly rejects that schedule.
  const row = participation(event('near', {
    start_at: '2026-11-17T09:00:00Z',
    end_at: new Date(end).toISOString(),
  }));
  assert.equal(canOpenMyEventChat(row, end - 1), true);
  assert.equal(canOpenMyEventChat(row, end), false);
  assert.equal(canOpenMyEventChat(participation(event('reversed', {
    end_at: new Date(end).toISOString(),
  })), end - 1), false,
  'the same cutoff cannot make a reversed schedule eligible');
  assert.equal(canOpenMyEventChat(participation(row.activity, {left_at:'2026-11-17T11:30:00Z'}), now), false);
  assert.equal(canOpenMyEventChat({...row, activity:null}, now), false);
  assert.equal(canOpenMyEventChat({...row, activity:event('invalid', {end_at:'broken'})}, now), false);
});

test('v300 cancellation and completion close chat immediately',()=>{
  const early='2026-11-17T09:00:00Z';
  const cancelled=participation(event('cancelled-chat',{
    status:'CANCELLED',cancelled_at:early,
    end_at:'2026-11-25T12:00:00Z',
  }));
  assert.equal(canOpenMyEventChat(cancelled,Date.parse(early)),false);
  assert.equal(canOpenMyEventChat(cancelled,Date.parse(early)+1),false);
  assert.equal(canOpenMyEventChat(participation(event('completed',{status:'COMPLETED'})),now),false);
  assert.equal(canOpenMyEventChat(participation(event('cancelled-unknown',{
    status:'CANCELLED',cancelled_at:null,
  })),Date.parse(early)),false);
});
