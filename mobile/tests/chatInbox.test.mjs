import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildChatInbox, filterChatInbox } from '../chatInbox.ts';

const now = Date.parse('2026-11-16T13:00:00Z');
const upcoming = '2026-11-17T12:00:00Z';
const end = '2026-11-17T13:00:00Z';
const a = { id: 'a', title: 'Language exchange', start_at: upcoming, end_at: end, status: 'ACTIVE' };
const b = { id: 'b', title: 'Evening hiking', start_at: upcoming, end_at: end, status: 'ACTIVE' };
const c = { id: 'c', title: 'Chess club', start_at: upcoming, end_at: end, status: 'ACTIVE' };
const event = (id, activity_id, sent_at) => ({ id, activity_id, sent_at });

test('includes joined and organized chats, deduplicates organizer', () => {
  const rows=buildChatInbox([{activity_id:'a',left_at:null,activity:a}, {activity_id:'b',left_at:null,activity:b}],
    [b,c],[],{},now);
  assert.deepEqual(new Set(rows.map(r=>r.activity.id)),new Set(['a','b','c']));
  assert.equal(rows.find(r=>r.activity.id==='b').role,'Organizer');
  assert.equal(rows.find(r=>r.activity.id==='a').role,'Joined');
});
test('never includes a left event or chat past its 20h closing window', () => {
  const expired = { ...a, id:'expired', end_at: '2026-11-15T00:00:00Z' };
  const rows=buildChatInbox([
    {activity_id:'a',left_at:'2026-11-16T12:00:00Z',activity:a},
    {activity_id:'expired',left_at:null,activity:expired},
    {activity_id:'b',left_at:null,activity:b},
  ],[expired],[],{},now);
  assert.deepEqual(rows.map(row=>row.activity.id), ['b']);
});
test('unread conversations sort first and incoming timestamps use real metadata',()=>{
  const rows=buildChatInbox([{activity_id:'a',left_at:null,activity:a},
    {activity_id:'b',left_at:null,activity:b},
    {activity_id:'c',left_at:null,activity:c}],[],
  [event('1','a','2026-11-16T12:55:00Z'),event('2','b','2026-11-16T12:30:00Z'),
   event('3','b','2026-11-16T12:59:00Z'),event('4','unknown','2026-11-16T13:00:00Z')],
  {a:3},now);
  assert.equal(rows[0].activity.id,'a');
  assert.equal(rows[1].activity.id,'b');
  assert.equal(rows[1].lastIncomingAt,'2026-11-16T12:59:00Z');
  assert.equal(rows.find(r=>r.activity.id==='c').lastIncomingAt,null);
});
test('search ignores case and unread filter uses real unread count',()=>{
  const rows=buildChatInbox([{activity_id:'a',left_at:null,activity:a},
    {activity_id:'b',left_at:null,activity:b}],[],[],{a:2},now);
  assert.deepEqual(filterChatInbox(rows,'lAnGuAge',false).map(r=>r.activity.id),['a']);
  assert.deepEqual(filterChatInbox(rows,'',true).map(r=>r.activity.id),['a']);
  assert.deepEqual(filterChatInbox(rows,'hIkInG',true),[]);
});
test('empty and malformed input does not fabricate chats',()=>{
  assert.deepEqual(buildChatInbox([],[],[],{},now),[]);
  assert.deepEqual(buildChatInbox([{activity_id:'ghost',left_at:null,activity:null}],[],
    [event('1','ghost','garbage')],{},now),[]);
});

test('v119 cancelled group disappears 20 hours from cancellation, not future scheduled end',()=>{
 const cancelled={...a,id:'cancelled',status:'CANCELLED',
   cancelled_at:'2026-11-15T10:00:00Z',
   end_at:'2026-11-21T13:00:00Z'};
 const justBefore=Date.parse(cancelled.cancelled_at)+20*3600_000-1;
 const atClose=justBefore+1;
 const member={activity_id:'cancelled',left_at:null,activity:cancelled};
 assert.deepEqual(buildChatInbox([member],[],[],{},justBefore).map(x=>x.activity.id),['cancelled']);
 assert.deepEqual(buildChatInbox([member],[cancelled],[],{},atClose),[]);
 assert.deepEqual(buildChatInbox([{...member,activity:{...cancelled,cancelled_at:null}}],[],[],{},justBefore),[]);
});
