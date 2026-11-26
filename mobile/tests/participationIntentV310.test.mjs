import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {participationMethod310} from '../participationIntent310.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const event={id:'A',organizer_id:'owner',status:'ACTIVE',registration_open:true,start_at:'2026-11-27T09:00:00Z',end_at:'2026-11-27T10:00:00Z'};
const now=Date.parse(event.start_at)-1;
const member={activity_id:'A',left_at:null,attendance_status:'JOINED',checked_in_at:null,check_in_method:null};
const method=(intent,membership,changes={},user='member',time=now)=>participationMethod310(intent,{...event,...changes},membership,user,time);
test('v310 explicit intent cannot reverse after membership changes',()=>{
 assert.equal(method('join',null),'POST');
 assert.equal(method('join',member),null);
 assert.equal(method('leave',member),'DELETE');
 assert.equal(method('leave',null),null);
 const left={...member,left_at:'2026-11-26T10:00:00Z'};
 assert.equal(method('leave',left),null);
 assert.equal(method('join',left),'POST');
});
test('v310 leave allowed with closed registration, join is not',()=>{
 assert.equal(method('leave',member,{registration_open:false}),'DELETE');
 assert.equal(method('join',null,{registration_open:false}),null);
});
test('v310 terminal, expired, wrong-event and organizer intents fail closed',()=>{
 for(const intent of ['join','leave']){
  const row=intent==='join'?null:member;
  for(const status of ['CANCELLED','COMPLETED'])assert.equal(method(intent,row,{status}),null);
  assert.equal(method(intent,row,{},'member',now+1),null);
  assert.equal(method(intent,row,{},'owner'),null);
  assert.equal(method(intent,{...member,activity_id:'B'}),null);
  assert.equal(method(intent,{...member,left_at:'bad'}),null);
 }
});
test('v310 A-B-A and token changes invalidate confirmation revision',()=>{
 const a={scope:'A|user|token1',revision:0};
 const b=nextGroupSendOwner202(a,'B|user|token1');
 const again=nextGroupSendOwner202(b,a.scope);
 assert.equal(currentGroupSend202(a.revision,again),false);
 assert.equal(currentGroupSend202(a.revision,nextGroupSendOwner202(a,'A|user|token2')),false);
});
test('v310 runtime wiring uses explicit intent and prevents stale reads',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 assert.ok(app.includes("joinLeaveSelectedActivity('join',selected.id,participationRevision310,renderedGeneration)"));
 assert.ok(app.includes("joinLeaveSelectedActivity('leave',eventId,participationRevision310,renderedGeneration)"));
 assert.ok(app.includes('participationPending310.current?.eventId===id'));
 assert.ok(app.includes('if(participationPending310.current===pending)participationPending310.current=null'));
 assert.ok(app.includes('if(sameView())setChatRetryTick242(value=>value+1)'));
});
test('v310 organizer confirms only current active event and does not reopen old screen',()=>{
 const src=readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
 assert.ok(src.includes('statePrompt310.current!==prompt||!sameView()||actionInFlight.current'));
 assert.ok(src.includes("stateContext310.current.selected?.status!=='ACTIVE'"));
 assert.ok(src.includes('if(!sameSession())return;'));
 assert.ok(src.includes('if(sameView())await showDetails(changed)'));
});
