import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateActivityDraft, draftFromActivity, withDemoSchedule } from '../organizerValidation.ts';

const now = Date.parse('2026-11-16T00:00:00Z');
function form(changes = {}) {
  return {
    title: ' Campus workshop ', description: 'Study session', category: 'Education',
    latitude: '37.5503', longitude: '127.0731', locationName: 'Sejong University',
    startAt: '2026-11-20T15:00:00+09:00', endAt: '2026-11-20T17:00:00+09:00',
    capacity: '12', registrationOpen: true, attendanceEnabled: false, checkInMode: 'STANDARD',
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

test('dates require a timezone and an increasing interval, with no limit on the chosen day', () => {
  assert.throws(() => payload({ startAt: '2026-11-20T15:00:00' }), /timezone/);
  assert.throws(() => payload({ endAt: '2026-11-20T14:00:00+09:00' }), /End must/);
  assert.equal(payload({ startAt: '2026-11-15T15:00:00+09:00' }).start_at, '2026-11-15T06:00:00.000Z');
  assert.equal(payload({
    startAt: '2026-12-05T15:00:00+09:00',
    endAt: '2026-12-05T17:00:00+09:00',
  }).start_at, '2026-12-05T06:00:00.000Z');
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
    checkInOpensAt: '2026-11-20T18:00:00+09:00',
    checkInClosesAt: '2026-11-20T16:00:00+09:00',
  }), /Check-in/);
  const event = payload({
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-20T14:45:00+09:00',
    checkInClosesAt: '2026-11-20T15:30:00+09:00',
  });
  assert.equal(event.check_in_opens_at, '2026-11-20T05:45:00.000Z');
  assert.equal(event.check_in_closes_at, '2026-11-20T06:30:00.000Z');
});

test('test mode sends no window and needs no window input', () => {
  const result = payload({
    attendanceEnabled: true, checkInMode: 'TEST',
    checkInOpensAt: '2026-11-20T14:45:00+09:00', checkInClosesAt: '',
  });
  assert.equal(result.attendance_enabled, true);
  assert.equal(result.check_in_opens_at, null);
  assert.equal(result.check_in_closes_at, null);
  assert.equal(result.check_in_mode, 'TEST');
});

test('a draft built from an activity keeps its check-in mode', () => {
  const activity = {
    id: 'test-mode', title: 'Workshop', description: '', category: 'Campus',
    latitude: 37.55, longitude: 127.07, location_name: 'Sejong',
    start_at: '2026-11-20T15:00:00+09:00', end_at: '2026-11-20T17:00:00+09:00',
    capacity: null, status: 'ACTIVE', attendance_enabled: true, registration_open: true,
    check_in_opens_at: null, check_in_closes_at: null, check_in_mode: 'TEST',
  };
  const draft = draftFromActivity(activity);
  assert.equal(draft.checkInMode, 'TEST');
  assert.equal(validateActivityDraft(draft, activity, now).check_in_mode, 'TEST');
  assert.equal(draftFromActivity({ ...activity, check_in_mode: undefined }).checkInMode, 'STANDARD');
});

test('a real check-in is sent as STANDARD', () => {
  assert.equal(payload().check_in_mode, 'STANDARD');
});

test('a two-day attendance window outlasting a short event is accepted', () => {
  const result = payload({
    endAt: '2026-11-20T16:00:00+09:00',
    attendanceEnabled: true,
    checkInOpensAt: '2026-11-19T15:00:00+09:00',
    checkInClosesAt: '2026-11-21T15:00:00+09:00',
  });
  assert.equal(result.check_in_opens_at, '2026-11-19T06:00:00.000Z');
  assert.equal(result.check_in_closes_at, '2026-11-21T06:00:00.000Z');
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

test('quick demo schedule opens check-in immediately and stays a valid payload', () => {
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
