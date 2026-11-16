import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateActivityDraft, draftFromActivity, withDemoSchedule } from '../organizerValidation.ts';

const now = Date.parse('2026-11-16T00:00:00Z');
function form(changes = {}) {
  return {
    title: ' Campus workshop ', description: 'Study session', category: 'Education',
    latitude: '37.5503', longitude: '127.0731', locationName: 'Sejong University',
    startAt: '2026-11-20T15:00:00+09:00', endAt: '2026-11-20T17:00:00+09:00',
    capacity: '12', registrationOpen: true, attendanceEnabled: false,
    checkInOpensAt: '', checkInClosesAt: '', ...changes,
  };
}
function payload(changes = {}, existing = null) {
  return validateActivityDraft(form(changes), existing, now);
}

test('valid publication is normalized for the FastAPI contract', () => {
  const result = payload();
  assert.equal(result.title, 'Campus workshop');
  assert.equal(result.start_at, '2026-11-20T06:00:00.000Z');
  assert.equal(result.capacity, 12);
  assert.equal(result.attendance_enabled, false);
  assert.equal(result.check_in_opens_at, null);
  assert.equal(result.check_in_closes_at, null);
});

test('activity publication validates required text and map coordinates', () => {
  assert.throws(() => payload({ title: ' ' }), /Title/);
  assert.throws(() => payload({ category: ' ' }), /Category/);
  assert.throws(() => payload({ locationName: ' ' }), /Location/);
  assert.throws(() => payload({ latitude: '91' }), /map location/);
  assert.throws(() => payload({ longitude: '-181' }), /map location/);
  assert.throws(() => payload({ latitude: 'bogus' }), /map location/);
});

test('dates require a timezone, an increasing interval, and a 14-day publication window', () => {
  assert.throws(() => payload({ startAt: '2026-11-20T15:00:00' }), /timezone/);
  assert.throws(() => payload({ endAt: '2026-11-20T14:00:00+09:00' }), /End must/);
  assert.throws(() => payload({ startAt: '2026-11-15T15:00:00+09:00' }), /14 days/);
  assert.throws(() => payload({
    startAt: '2026-12-05T15:00:00+09:00',
    endAt: '2026-12-05T17:00:00+09:00',
  }), /14 days/);
});

test('PostgreSQL microsecond timestamps remain editable', () => {
  const activity = {
    id: 'test-id', title: 'Workshop', description: 'Demo', category: 'Campus',
    latitude: 37.55, longitude: 127.07, location_name: 'Sejong',
    start_at: '2026-11-20T15:00:00.123456+09:00',
    end_at: '2026-11-20T17:00:00.123456+09:00',
    capacity: null, status: 'ACTIVE', attendance_enabled: false, registration_open: true,
    check_in_opens_at: null, check_in_closes_at: null,
  };
  const draft = draftFromActivity(activity);
  const result = validateActivityDraft(draft, activity, now);
  assert.equal(result.capacity, null);
  assert.equal(result.start_at, activity.start_at);
  assert.equal(result.end_at, activity.end_at);
});

test('capacity must be a positive integer if supplied', () => {
  assert.throws(() => payload({ capacity: '1.5' }), /whole number/);
  assert.throws(() => payload({ capacity: '-1' }), /whole number/);
  assert.equal(payload({ capacity: '' }).capacity, null);
});

test('optional attendance requires an eligible check-in window', () => {
  assert.throws(() => payload({ attendanceEnabled: true }), /timezone/);
  assert.throws(() => payload({
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-20T16:00:00+09:00',
    checkInClosesAt: '2026-11-20T18:00:00+09:00',
  }), /Check-in/);
  const event = payload({
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-20T14:45:00+09:00',
    checkInClosesAt: '2026-11-20T15:30:00+09:00',
  });
  assert.equal(event.check_in_opens_at, '2026-11-20T05:45:00.000Z');
  assert.equal(event.check_in_closes_at, '2026-11-20T06:30:00.000Z');
});

test('attendance never opens earlier than start minus 15 minutes', () => {
  assert.throws(() => payload({
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-20T14:44:59+09:00',
    checkInClosesAt: '2026-11-20T15:30:00+09:00',
  }), /15 minutes/);
});

test('attendance never stays open past start plus 30 minutes', () => {
  assert.throws(() => payload({
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-20T14:45:00+09:00',
    checkInClosesAt: '2026-11-20T15:30:01+09:00',
  }), /30 minutes/);
});

test('editing attendance does not truncate PostgreSQL microseconds', () => {
  const activity = {
    id: 'microseconds', title: 'Workshop', description: '', category: 'Campus',
    latitude: 37.55, longitude: 127.07, location_name: 'Sejong',
    start_at: '2026-11-20T15:00:00.123456+09:00',
    end_at: '2026-11-20T17:00:00.654321+09:00',
    capacity: 12, status: 'ACTIVE', attendance_enabled: true, registration_open: true,
    check_in_opens_at: '2026-11-20T14:45:00.123456+09:00',
    check_in_closes_at: '2026-11-20T15:30:00.123456+09:00',
  };
  const draft = draftFromActivity(activity);
  draft.description = 'Updated note, no schedule changes';
  const result = validateActivityDraft(draft, activity, now);
  assert.equal(result.start_at, activity.start_at);
  assert.equal(result.end_at, activity.end_at);
  assert.equal(result.check_in_opens_at, activity.check_in_opens_at);
  assert.equal(result.check_in_closes_at, activity.check_in_closes_at);
});

test('an intentional schedule edit still serializes the new instant', () => {
  const existing = {
    id: 'microseconds', title: 'Workshop', description: '', category: 'Campus',
    latitude: 37.55, longitude: 127.07, location_name: 'Sejong',
    start_at: '2026-11-20T15:00:00.123456+09:00',
    end_at: '2026-11-20T17:00:00.654321+09:00',
    capacity: null, status: 'ACTIVE', attendance_enabled: false, registration_open: true,
    check_in_opens_at: null, check_in_closes_at: null,
  };
  const draft = draftFromActivity(existing);
  draft.startAt = '2026-11-20T16:00:00+09:00';
  const result = validateActivityDraft(draft, existing, now);
  assert.equal(result.start_at, '2026-11-20T07:00:00.000Z');
  assert.equal(result.end_at, existing.end_at);
});

test('invalid calendar dates are rejected instead of rolling into another month', () => {
  assert.throws(() => payload({ startAt: '2026-02-30T15:00:00+09:00' }), /Start: invalid date or time/);
  assert.throws(() => payload({ endAt: '2026-04-31T17:00:00+09:00' }), /End: invalid date or time/);
  assert.throws(() => payload({ startAt: '2025-02-29T15:00:00+09:00' }), /Start: invalid date or time/);
  assert.throws(() => payload({ endAt: '2026-11-31T17:00:00+09:00' }), /End: invalid date or time/);
});

test('quick demo schedule opens check-in immediately without bypassing the 14-day rule', () => {
  const clock = Date.parse('2026-11-16T09:00:00Z');
  const original = form({ title: ' Demo event ', capacity: '8', category: 'Campus' });
  const scheduled = withDemoSchedule(original, new Date(clock));
  assert.equal(scheduled.title, original.title);
  assert.equal(scheduled.capacity, '8');
  assert.equal(scheduled.attendanceEnabled, true);
  assert.equal(Date.parse(scheduled.startAt), clock + 10 * 60_000);
  assert.equal(Date.parse(scheduled.endAt), clock + 130 * 60_000);
  assert.equal(Date.parse(scheduled.checkInOpensAt), clock - 5 * 60_000);
  assert.equal(Date.parse(scheduled.checkInClosesAt), clock + 40 * 60_000);
  const valid = validateActivityDraft(scheduled, null, clock);
  assert.equal(valid.attendance_enabled, true);
  assert.ok(Date.parse(valid.check_in_opens_at) <= clock);
  assert.ok(Date.parse(valid.check_in_closes_at) > clock);
});
