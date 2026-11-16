import { test } from 'node:test';
import assert from 'node:assert/strict';
import { organizerStepError, remainingCharacters, ORGANIZER_STEPS } from '../organizerWizard.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const draft = (updates = {}) => ({
  title: 'Lacrosse practice', description: '', category: 'Sports',
  locationName: 'Sejong University sports field', latitude: '37.55', longitude: '127.07',
  startAt: '2026-11-18T12:00:00Z', endAt: '2026-11-18T14:00:00Z',
  capacity: '15', registrationOpen: true, attendanceEnabled: false,
  checkInOpensAt: '', checkInClosesAt: '', ...updates,
});

test('wizard has three predictable steps and leaves character input unchanged', () => {
  assert.deepEqual([...ORGANIZER_STEPS], ['Basics', 'When & where', 'Review & publish']);
  assert.equal(remainingCharacters('Hello', 120), 115);
  assert.equal(remainingCharacters('x'.repeat(120), 120), 0);
});

test('Basics checks title/category but leaves description optional', () => {
  assert.equal(organizerStepError(0, draft()), null);
  assert.match(organizerStepError(0, draft({title: ' '})), /title/);
  assert.match(organizerStepError(0, draft({category: ''})), /category/);
  assert.equal(organizerStepError(0, draft({description: ''})), null);
  assert.match(organizerStepError(0, draft({title: 'a'.repeat(121)})), /title/);
});

test('When & where rejects missing place, invalid pin, bad dates and reversed ranges', () => {
  const start = '2026-11-18T12:00:00Z', end = '2026-11-18T14:00:00Z';
  assert.equal(organizerStepError(1, draft(), start, end, null, now), null);
  assert.match(organizerStepError(1, draft({locationName: ''}), start, end, null, now), /location/i);
  assert.match(organizerStepError(1, draft({latitude: '91'}), start, end, null, now), /coordinates/);
  assert.match(organizerStepError(1, draft({longitude: 'oops'}), start, end, null, now), /coordinates/);
  assert.match(organizerStepError(1, draft(), 'wrong', end, null, now), /valid local/);
  assert.match(organizerStepError(1, draft(), end, start, null, now), /later/);
});

test('new schedules must be future and within 14 days; unchanged edits may remain past', () => {
  const start = '2026-11-18T12:00:00Z', end = '2026-11-18T14:00:00Z';
  const tooLate = new Date(now + 15 * 86400_000).toISOString();
  assert.match(organizerStepError(1, draft(), tooLate, new Date(Date.parse(tooLate) + 3600000).toISOString(), null, now), /14 days/);
  assert.match(organizerStepError(1, draft(), new Date(now - 1000).toISOString(), end, null, now), /later|future/);
  const previouslyStarted = {start_at: new Date(now - 3600000).toISOString()};
  assert.equal(organizerStepError(1, draft(), previouslyStarted.start_at, new Date(now + 3600000).toISOString(), previouslyStarted, now), null);
});
