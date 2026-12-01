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
const scheduledEnd=Date.parse(end);
const sample=(changes={})=>({
 id:'11111111-1111-4111-8111-111111111111',
 title:'Test study circle',category:'Study',location_name:'Campus',
 start_at:begin,end_at:end,status:'ACTIVE',
 cancelled_at:null,attendance_enabled:false,...changes,
});
const asMember=activity=>({
 activity_id:activity.id,activity,left_at:null,attendance_status:'JOINED',
 checked_in_at:null,check_in_method:null,
});
test('v301 ACTIVE chat closes exactly at scheduled end',()=>{
 assert.equal(chatClosesAt119(sample()),scheduledEnd);
 assert.equal(chatWindowOpen119(sample(),scheduledEnd-1),true);
 assert.equal(chatWindowOpen119(sample(),scheduledEnd),false);
 assert.equal(chatWindowOpen119(sample(),scheduledEnd+1),false);
});
test('v301 terminal events never advertise group access',()=>{
 for(const status of ['CANCELLED','COMPLETED']){
  const activity=sample({status,cancelled_at:cancel});
  const now=Date.parse(cancel);
  assert.equal(chatClosesAt119(activity),null);
  assert.equal(chatWindowOpen119(activity,now),false);
  assert.equal(canOpenMyEventChat(asMember(activity),now),false);
  assert.equal(canOpenOrganizerChat(activity,now),false);
  assert.equal(calendarChatEligible64('joined',activity,now),false);
  assert.equal(calendarChatEligible64('organized',activity,now),false);
  assert.equal(buildChatInbox([asMember(activity)],[activity],[],{},now).length,0);
 }
});
test('v301 active chat shortcuts share cutoff; former members and saved events excluded',()=>{
 const activity=sample();
 assert.equal(canOpenMyEventChat(asMember(activity),scheduledEnd-1),true);
 assert.equal(canOpenMyEventChat({...asMember(activity),left_at:cancel},scheduledEnd-1),false);
 assert.equal(canOpenOrganizerChat(activity,scheduledEnd-1),true);
 assert.equal(calendarChatEligible64('joined',activity,scheduledEnd-1),true);
 assert.equal(calendarChatEligible64('saved',activity,scheduledEnd-1),false);
 assert.equal(buildChatInbox([asMember(activity)],[activity],[],{},scheduledEnd-1).length,1);
 assert.equal(buildChatInbox([asMember(activity)],[activity],[],{},scheduledEnd).length,0);
});
test('v301 invalid times, unknown status and clocks fail closed',()=>{
 for(const broken of [sample({start_at:'bad'}),sample({end_at:'broken'}),sample({end_at:begin}),sample({status:'unknown'}),null,undefined]){
  assert.equal(chatClosesAt119(broken),null);
  assert.equal(chatWindowOpen119(broken,Date.parse(begin)),false);
 }
 for(const clock of [NaN,Infinity,-Infinity])assert.equal(chatWindowOpen119(sample(),clock),false);
});
test('v301 UTC and KST end timestamps are equivalent',()=>{
 assert.equal(chatClosesAt119(sample({end_at:'2026-11-24T20:00:00+09:00'})),scheduledEnd);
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
 const schema=readFileSync(new URL('../../database/proposal/lifecycle_v300.sql',import.meta.url),'utf8');
 assert.ok(schema.includes("a.status='ACTIVE'"));
 assert.ok(schema.includes("a.end_at > now()"));
});
test('v119 new helper parses cleanly as TypeScript and is completely read-only',()=>{
 const source=readFileSync(new URL('../chatWindow119.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('chatWindow119.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics,[]);
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('process.env'));
});
