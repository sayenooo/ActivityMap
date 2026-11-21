import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

import {chatClosesAt119,chatWindowOpen119} from '../chatWindow119.ts';
import {canOpenMyEventChat} from '../myEvents.ts';
import {buildChatInbox} from '../chatInbox.ts';
import {canOpenOrganizerChat} from '../organizerHub36.ts';
import {calendarChatEligible64} from '../calendarChatShortcut64.ts';

const begin='2026-11-17T08:00:00Z';
const end='2026-11-24T11:00:00Z';
const cancel='2026-11-17T10:00:00Z';
const cancellationEnd=Date.parse(cancel)+20*3600_000;
const scheduledEnd=Date.parse(end)+20*3600_000;
const sample=(changes={})=>({
 id:'11111111-1111-4111-8111-111111111111',
 title:'Test cancelled study circle',category:'Study',location_name:'Campus',
 start_at:begin,end_at:end,status:'CANCELLED',
 cancelled_at:cancel,attendance_enabled:false,...changes,
});
const asMember=activity=>({
 activity_id:activity.id,activity,left_at:null,attendance_status:'JOINED',
 checked_in_at:null,check_in_method:null,
});

test('v119 cancellation closes at actual cancelled_at plus 20h, not future end_at',()=>{
 assert.equal(chatClosesAt119(sample()),cancellationEnd);
 assert.notEqual(cancellationEnd,scheduledEnd);
});
test('v119 cutoff is exclusive for cancelled chat and not rounded to minute',()=>{
 assert.equal(chatWindowOpen119(sample(),cancellationEnd-1),true);
 assert.equal(chatWindowOpen119(sample(),cancellationEnd),false);
 assert.equal(chatWindowOpen119(sample(),cancellationEnd+1),false);
});
test('v119 ACTIVE and COMPLETED use scheduled end, never an unrelated cancellation marker',()=>{
 for(const status of ['ACTIVE','COMPLETED']){
  const activity=sample({status});
  assert.equal(chatClosesAt119(activity),scheduledEnd);
  assert.equal(chatWindowOpen119(activity,scheduledEnd-1),true);
  assert.equal(chatWindowOpen119(activity,scheduledEnd),false);
 }
});
test('v119 missing or invalid cancellation timestamp fails closed',()=>{
 for(const cancelled_at of [null,undefined,'','bad-date']){
  assert.equal(chatClosesAt119(sample({cancelled_at})),null);
  assert.equal(chatWindowOpen119(sample({cancelled_at}),Date.parse(begin)),false);
 }
});
test('v119 bad schedule and unknown status cannot advertise a group chat',()=>{
 for(const broken of [
  sample({start_at:'bad'}),sample({end_at:'broken'}),
  sample({end_at:begin}),sample({start_at:end}),
  sample({status:'unknown'}),null,undefined,
 ]){
  assert.equal(chatWindowOpen119(broken,Date.parse(begin)),false);
  assert.equal(chatClosesAt119(broken),null);
 }
});
test('v119 invalid clocks never create a fake available chat',()=>{
 for(const clock of [NaN,Infinity,-Infinity])assert.equal(chatWindowOpen119(sample(),clock),false);
});
test('v119 UTC and KST timestamps represent the same instant',()=>{
 const seoul=sample({cancelled_at:'2026-11-17T19:00:00+09:00'});
 assert.equal(chatClosesAt119(seoul),cancellationEnd);
});
test('v119 My Events shortcut cannot outlive cancellation even when scheduled for next week',()=>{
 const membership=asMember(sample());
 assert.equal(canOpenMyEventChat(membership,cancellationEnd-1),true);
 assert.equal(canOpenMyEventChat(membership,cancellationEnd),false);
 assert.equal(canOpenMyEventChat({...membership,left_at:cancel},cancellationEnd-1),false);
});
test('v119 Chats inbox removes cancelled organizer and member at same boundary',()=>{
 const activity=sample();
 assert.equal(buildChatInbox([asMember(activity)],[activity],[],{},cancellationEnd-1).length,1);
 assert.equal(buildChatInbox([asMember(activity)],[activity],[],{},cancellationEnd).length,0);
});
test('v119 Organizer and Calendar use the same cancellation cutoff',()=>{
 const activity=sample();
 assert.equal(canOpenOrganizerChat(activity,cancellationEnd-1),true);
 assert.equal(canOpenOrganizerChat(activity,cancellationEnd),false);
 assert.equal(calendarChatEligible64('joined',activity,cancellationEnd-1),true);
 assert.equal(calendarChatEligible64('organized',activity,cancellationEnd),false);
 assert.equal(calendarChatEligible64('saved',activity,cancellationEnd-1),false);
});
test('v119 completed events are still eligible for read-only window when server permits',()=>{
 const activity=sample({status:'COMPLETED'});
 assert.equal(calendarChatEligible64('organized',activity,scheduledEnd-1),true);
 assert.equal(canOpenMyEventChat(asMember(activity),scheduledEnd-1),true);
 assert.equal(buildChatInbox([asMember(activity)],[],[],{},scheduledEnd).length,0);
});
test('v119 all four UI selectors use shared helper; no new auth, location or network calls',()=>{
 const root=new URL('../',import.meta.url);
 const source=readFileSync(new URL('chatWindow119.ts',root),'utf8');
 for(const file of ['myEvents.ts','chatInbox.ts','organizerHub36.ts','calendarChatShortcut64.ts']){
  const body=readFileSync(new URL(file,root),'utf8');
  assert.ok(body.includes('chatWindowOpen119('),file);
 }
 for(const marker of ['fetch(', 'location','SecureStore','service_role',
  'Authorization','POST','request(', 'setInterval(']){
  assert.ok(!source.includes(marker),marker);
 }
});
test('v119 rule tracks database chat_readable source, not a guessed closure policy',()=>{
 const schema=readFileSync(new URL('../../database/migrations/20261116_chat_window_20h.sql',import.meta.url),'utf8');
 assert.ok(schema.includes("a.status = 'CANCELLED' then a.cancelled_at else a.end_at"));
 assert.ok(schema.includes("interval '20 hours'"));
});
test('v119 new helper parses cleanly as TypeScript and is completely read-only',()=>{
 const source=readFileSync(new URL('../chatWindow119.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('chatWindow119.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics,[]);
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('process.env'));
});
