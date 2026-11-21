import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileActivitySummary, profileInitial } from '../profileSummary.ts';

const now = Date.parse('2026-11-17T10:00:00Z');
function activity(id, changes = {}) {
  return { id, title:'Campus activity '+id, location_name:'Sejong University',
    start_at:'2026-11-18T09:00:00Z', end_at:'2026-11-18T11:00:00Z',
    status:'ACTIVE', ...changes };
}
function membership(event, changes = {}) {
  return { activity_id:event.id, left_at:null, attendance_status:'JOINED', activity:event, ...changes };
}
test('profile shows real current membership/check-in counts without mutating API rows', () => {
  const rows=[
    membership(activity('a'), {attendance_status:'CHECKED_IN'}),
    membership(activity('b')),
    membership(activity('c', {status:'COMPLETED'})),
    membership(activity('d'), {left_at:'2026-11-17T08:00:00Z'}),
  ];
  const previous = rows.slice();
  const summary=profileActivitySummary(rows, now);
  assert.equal(summary.joined, 3);
  assert.equal(summary.checkedIn, 1);
  assert.equal(summary.upcoming, 2);
  assert.deepEqual(rows, previous);
});

test('next activity is nearest upcoming event, including ongoing events', () => {
  const far=membership(activity('far',{start_at:'2026-11-22T09:00:00Z',end_at:'2026-11-22T11:00:00Z'}));
  const current=membership(activity('current',{start_at:'2026-11-17T09:00:00Z',end_at:'2026-11-17T11:00:00Z'}));
  const near=membership(activity('near'));
  const result=profileActivitySummary([far,near,current],now);
  assert.equal(result.nextEvent?.id,'current');
  assert.equal(result.upcoming,3);
});

test('profile does not count cancelled, completed, expired or invalid events as upcoming', () => {
  const rows=[
    membership(activity('cancel',{status:'CANCELLED'})),
    membership(activity('complete',{status:'COMPLETED'})),
    membership(activity('past',{start_at:'2026-11-16T09:00:00Z',end_at:'2026-11-16T11:00:00Z'})),
    membership(activity('bad',{end_at:'invalid'})),
  ];
  const result=profileActivitySummary(rows,now);
  assert.equal(result.joined,4);
  assert.equal(result.upcoming,0);
  assert.equal(result.nextEvent,null);
});

test('deduplication and missing membership data never fabricate activity totals', () => {
  const a=membership(activity('a'));
  const result=profileActivitySummary([a,a,{activity_id:'a',left_at:null,attendance_status:'CHECKED_IN',activity:a.activity},
    {activity_id:'b',left_at:null,attendance_status:'JOINED',activity:null},
    {activity_id:'c',left_at:'2026-11-17T00:00:00Z',attendance_status:'JOINED',activity:activity('c')}],now);
  assert.equal(result.joined,2);
  assert.equal(result.checkedIn,0);
  assert.equal(result.upcoming,1);
  assert.equal(result.nextEvent?.id,'a');
});

test('profile avatar initials use name or email without inventing a profile photo',()=>{
  assert.equal(profileInitial('  Zhansaya  ','email@example.com'),'Z');
  assert.equal(profileInitial(null,' username@example.com'),'U');
  assert.equal(profileInitial('',''),'?' );
  assert.equal(profileInitial('🙂 Person','x@y.com'),'🙂');
});
