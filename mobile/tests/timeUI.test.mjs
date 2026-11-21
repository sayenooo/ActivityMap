import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateTimeParts, resolveLocalTime, displayEventTime, displayMessageTime } from '../timeUI.ts';

const src = '2026-11-20T15:00:00+09:00';
test('local date input shows readable DD.MM.YYYY + HH:mm', () => {
  assert.deepEqual(dateTimeParts(src), dateTimeParts(new Date(src).toISOString()));
  assert.match(dateTimeParts(src).date, /^\d{2}\.\d{2}\.\d{4}$/);
  assert.match(dateTimeParts(src).time, /^\d{2}:\d{2}$/);
});
test('unchanged date fields preserve exact PostgreSQL microseconds', () => {
  const precise = '2026-11-20T06:00:00.123456+00:00';
  assert.equal(resolveLocalTime(dateTimeParts(precise), precise, 'Start'), precise);
});
test('changed local input returns valid ISO instant at local wall-clock time', () => {
  const parts = dateTimeParts(src);
  const date = Number(parts.date.slice(0, 2));
  const changed = {...parts, date: String(date + 1).padStart(2,'0') + parts.date.slice(2)};
  const parsed = resolveLocalTime(changed, src, 'Start');
  assert.deepEqual(dateTimeParts(parsed), changed);
  assert.match(parsed, /Z$/);
});
test('invalid dates do not roll over silently', () => {
  for(const [date,time] of [['31.02.2026','12:30'], ['00.11.2026','13:00'], ['20.11.2026','25:00'],['20-11-2026','13:00'],['20.11.2026','13:60']]) {
    assert.throws(() => resolveLocalTime({date,time}, src, 'Start'), /Start:/);
  }
});
test('display timestamps are readable and not ISO', () => {
  assert.match(displayEventTime(src), /20\s+Nov\s+2026|19\s+Nov\s+2026/);
  assert.match(displayMessageTime(src), /^\d{2}:\d{2}$/);
  assert.equal(displayEventTime('invalid'), 'Time unavailable');
  assert.equal(displayMessageTime('invalid'), '');
});
