import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {invitationStartHint82,organizeChatInvitations82,
  invitationTimeHint82} from '../invitationSchedule82.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {invitationPage79} from '../invitationList79.ts';
import {buildActivityInvitation} from '../activityShare.ts';
import {parseActivityInvitation72} from '../activityInvitation72.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationSchedule82.ts');
const sender='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const sharedAt=Date.parse('2026-11-01T00:00:00Z');
const localStart=(day,hour=12)=>new Date(2026,10,day,hour,0,0,0).getTime();
function message(n,day,changes={}){
  const start=new Date(localStart(day)).toISOString();
  const end=new Date(localStart(day)+7200000).toISOString();
  const activity={title:'Event '+n,location_name:'Sejong Campus',
    start_at:start,end_at:end,status:'ACTIVE',registration_open:true};
  return {id:String(n).padStart(8,'0')+'-0000-4000-8000-000000000001',
    sender_id:sender,content:buildActivityInvitation(activity,sharedAt),
    sent_at:new Date(sharedAt+n*60000).toISOString(),
    read_at:null,deleted_at:null,...changes};
}
const raw=[
  message(1,27),message(2,22),message(3,25),message(4,19),message(5,23),
];
const cards=listChatInvitations78(raw);
const source=new Map(raw.map(row=>[row.id,row]));
const apply=(sort='recent',window='all',now=localStart(20),rows=cards,data=source)=>
  organizeChatInvitations82(rows,data,sort,window,now);

test('v82 strict parser accepts the exact generated en-GB displayEventTime format',()=>{
  const actual=parseActivityInvitation72(raw[0].content);
  assert.ok(actual);
  assert.equal(invitationStartHint82(actual.when),localStart(27));
  assert.equal(invitationStartHint82('20 Nov 2026, 10:30'),
    new Date(2026,10,20,10,30).getTime());
});

test('v82 parser rejects invalid rollover dates and invalid clocks',()=>{
  for(const value of ['31 Feb 2026, 10:00','29 Feb 2026, 10:00',
    '20 Nov 2026, 24:00','20 Nov 2026, 10:60','00 Nov 2026, 10:00',
    '20 Foo 2026, 10:00','20 Nov 0000, 10:00','20 Nov 2026 10:00']){
    assert.equal(invitationStartHint82(value),null,value);
  }
  assert.ok(invitationStartHint82('29 Feb 2028, 10:00')!==null);
});

test('v82 parser ignores malformed text, timezone annotations and nonstring input',()=>{
  for(const value of [undefined,null,0,{},[],new Date(),
    '20 Nov 2026, 10:00Z','20 Nov 2026, 10:00+09:00',
    '20 Nov 2026, 10:00\nFake activity','20 nov 2026, 10:00']){
    assert.equal(invitationStartHint82(value),null);
  }
});

test('v82 recent sort keeps old v79 newest-message-first order',()=>{
  const ordered=apply('recent');
  assert.deepEqual(ordered.map(x=>x.id),cards.map(x=>x.id));
  assert.deepEqual(invitationPage79(ordered,0).rows.map(x=>x.title),
    ['Event 5','Event 4','Event 3','Event 2']);
});

test('v82 event date ascending shows the nearest event first, not newest message',()=>{
  const ordered=apply('event-soonest');
  assert.deepEqual(invitationPage79(ordered,0).rows.map(x=>x.title),
    ['Event 4','Event 2','Event 5','Event 3']);
  assert.deepEqual(invitationPage79(ordered,1).rows.map(x=>x.title),
    ['Event 1']);
});

test('v82 upcoming removes prior-start events using the device-local hint',()=>{
  assert.deepEqual(apply('event-soonest','upcoming',localStart(24))
    .slice().reverse().map(x=>x.title),['Event 3','Event 1']);
  assert.deepEqual(apply('recent','upcoming',localStart(24)).map(x=>x.title),
    ['Event 1','Event 3']);
});

test('v82 event start exactly at now is considered upcoming',()=>{
  const at=localStart(22);
  const ids=apply('recent','upcoming',at).map(x=>x.title);
  assert.ok(ids.includes('Event 2'));
  assert.ok(!ids.includes('Event 4'));
});

test('v82 unrecognized date is kept last in All event sort but removed from Upcoming',()=>{
  const unknown=message(6,29);
  unknown.content=unknown.content.replace(/📅 [^\n]+/, '📅 Time to be confirmed');
  const rows=[...raw,unknown],entries=listChatInvitations78(rows),map=new Map(rows.map(x=>[x.id,x]));
  assert.equal(entries.length,6);
  assert.equal(invitationPage79(apply('event-soonest','all',localStart(18),entries,map),0)
    .rows.at(0).title,'Event 4');
  const all=invitationPage79(apply('event-soonest','all',localStart(18),entries,map),1);
  assert.equal(all.rows.at(-1).title,'Event 6');
  assert.equal(apply('recent','upcoming',localStart(18),entries,map).length,5);
});

test('v82 deleted or changed invitations cannot be brought back by sorting',()=>{
  const modified=new Map(source);
  modified.set(raw[0].id,{...raw[0],deleted_at:'2026-11-18T15:00:00Z'});
  assert.ok(!apply('event-soonest','all',localStart(18),cards,modified)
    .some(x=>x.id===raw[0].id));
  modified.set(raw[1].id,{...raw[1],content:'edited ordinary message'});
  assert.ok(!apply('recent','all',localStart(18),cards,modified)
    .some(x=>x.id===raw[1].id));
});

test('v82 invalid input or unbounded collection fails safely',()=>{
  for(const mode of ['other',null,1]){
    assert.deepEqual(apply(mode),[]);
  }
  for(const mode of ['invalid',null,1]){
    assert.deepEqual(apply('recent',mode),[]);
  }
  assert.deepEqual(apply('recent','all',NaN),[]);
  assert.deepEqual(apply('recent','all',Infinity),[]);
  assert.deepEqual(apply('recent','all',localStart(18),new Array(101).fill(cards[0])),[]);
  assert.deepEqual(apply('recent','all',localStart(18),cards,{}),[]);
});

test('v82 sorting never mutates cards, source map, original messages',()=>{
  const a=JSON.stringify(cards),b=JSON.stringify(raw),c=Array.from(source.keys()).join(',');
  apply('event-soonest','upcoming',localStart(18));
  apply('recent','all',localStart(18));
  assert.equal(JSON.stringify(cards),a);
  assert.equal(JSON.stringify(raw),b);
  assert.equal(Array.from(source.keys()).join(','),c);
});

test('v82 time badges explicitly say date hint, not confirmed availability',()=>{
  assert.equal(invitationTimeHint82('20 Nov 2026, 12:00',localStart(19)),'Upcoming date');
  assert.equal(invitationTimeHint82('20 Nov 2026, 12:00',localStart(21)),'Past date');
  assert.equal(invitationTimeHint82('date unknown',localStart(19)),'Unverified date');
  assert.equal(invitationTimeHint82('20 Nov 2026, 12:00',NaN),'Unverified date');
  assert.ok(chat.includes('· verify in Explore'));
});

test('v82 sender timezone is not silently inferred from the formatted invitation',()=>{
  assert.ok(helper.includes('sender'));
  assert.ok(helper.includes('not the original ISO instant or timezone'));
  assert.ok(!helper.includes('Date.parse(when)'));
  assert.ok(chat.includes('Dates come from shared invitation text (local time); verify the event in Explore.'));
});

test('v82 controls include accessible event sort and Upcoming with reset pagination',()=>{
  assert.ok(chat.includes('accessibilityLabel="Show upcoming invitation dates only"'));
  assert.ok(chat.includes("(['recent','event-soonest'] as const).map(mode=>"));
  assert.ok(chat.includes('Sort invitations by event date'));
  assert.ok(chat.includes('setInvitationSort82(mode);'));
  assert.ok(chat.includes("setInvitationWindow82(old=>old==='all'?'upcoming':'all')"));
  assert.ok(chat.includes('setInvitationListPage79(0);'));
});

test('v82 combines existing sender/title filters before event date ordering',()=>{
  assert.ok(chat.includes('const orderedInvitations82=useMemo(()=>organizeChatInvitations82('));
  assert.ok(chat.includes('filteredInvitations80,messageById,invitationSort82,invitationWindow82,now82'));
  assert.ok(chat.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
  assert.ok(chat.includes('invitationGroups83.rows.length===0'));
});

test('v82 controls reset with account or peer and clear filters stays complete',()=>{
  assert.ok(chat.includes("setInvitationSort82('recent');setInvitationWindow82('all');"));
  assert.ok(chat.includes("setInvitationDirection80('all');"));
  assert.ok(chat.includes('},[peerId,userId,token]);'));
  assert.ok(chat.includes('setInvitationSort82('));
});

test('v82 does not replace direct chat navigation, messaging or real Explore validation',()=>{
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('focusInvitation79(item);'));
  assert.ok(chat.includes('const current=invitationCardDetails81(item,messageById.get(item.id));'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  for(const forbidden of ['fetch(', 'api(', 'AsyncStorage','SecureStore','/join']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
});

test('v82 JSX remains valid with date controls and status hints',()=>{
  const file=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
  assert.ok(chat.includes('invitationTimeHint82(details81.when,now82)'));
});
