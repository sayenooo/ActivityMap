import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {invitationCardDetails81,invitationQuickAction81} from '../invitationCard81.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationCard81.ts');
const app=read('../App.tsx');
const now=Date.parse('2026-11-18T11:00:00Z');
const msgid='11111111-1111-4111-8111-111111111111';
const eventid='22222222-2222-4222-8222-222222222222';
const peer='33333333-3333-4333-8333-333333333333';
const activity={
  id:eventid,title:'Sunset lacrosse',location_name:'North campus field',
  start_at:'2026-11-20T12:00:00Z',end_at:'2026-11-20T14:00:00Z',
  status:'ACTIVE',registration_open:true,
};
const makeMessage=(hasId=true,changes={})=>{
  const {id,...legacy}=activity;
  return {id:msgid,sender_id:peer,
    content:buildActivityInvitation(hasId?activity:legacy,now),
    sent_at:'2026-11-18T11:01:00Z',read_at:null,deleted_at:null,...changes};
};
const card=message=>listChatInvitations78([message])[0];

test('v81 verified v74 invitation exposes title, schedule, venue and exact public ID',()=>{
  const m=makeMessage(),details=invitationCardDetails81(card(m),m);
  assert.equal(details?.title,activity.title);
  assert.equal(details?.location,activity.location_name);
  assert.ok(details?.when.includes('2026'));
  assert.equal(details?.activityId,eventid);
});

test('v81 original eight-line invitation has date and venue but no fake ID',()=>{
  const m=makeMessage(false),details=invitationCardDetails81(card(m),m);
  assert.equal(details?.title,activity.title);
  assert.equal(details?.location,activity.location_name);
  assert.equal(details?.activityId,undefined);
});

test('v81 read receipt does not remove loaded invitation details',()=>{
  const m=makeMessage(),later={...m,read_at:'2026-11-18T11:02:00Z'};
  assert.deepEqual(invitationCardDetails81(card(m),later),invitationCardDetails81(card(m),m));
});

test('v81 deleted or edited-away invitations never get quick actions',()=>{
  const m=makeMessage(),old=card(m);
  assert.equal(invitationCardDetails81(old,{...m,deleted_at:'2026-11-18T11:10:00Z'}),null);
  assert.equal(invitationCardDetails81(old,{...m,content:'Message deleted'}),null);
  const edited={...m,content:buildActivityInvitation({...activity,title:'Different event'},now)};
  assert.equal(invitationCardDetails81(old,edited),null);
});

test('v81 revalidates the current text for a changed venue or event ID',()=>{
  const m=makeMessage(),old=card(m);
  const venue={...m,content:buildActivityInvitation({...activity,location_name:'New venue'},now)};
  assert.equal(invitationCardDetails81(old,venue)?.location,'New venue');
  const idchanged={...m,content:buildActivityInvitation({
    ...activity,id:'44444444-4444-4444-8444-444444444444'},now)};
  assert.equal(invitationCardDetails81(old,idchanged),null);
});

test('v81 card and current message must have matching IDs, sent time, and title',()=>{
  const m=makeMessage(),old=card(m);
  assert.equal(invitationCardDetails81({...old,id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'},m),null);
  assert.equal(invitationCardDetails81({...old,sentAt:'2026-11-18T11:02:00Z'},m),null);
  assert.equal(invitationCardDetails81({...old,title:'Fake event'},m),null);
});

test('v81 fails closed for malformed records',()=>{
  const m=makeMessage(),old=card(m);
  for(const invalid of [null,undefined,'text',123,{},[]]){
    assert.equal(invitationCardDetails81(invalid,m),null);
    assert.equal(invitationCardDetails81(old,invalid),null);
  }
  assert.equal(invitationCardDetails81(old,{...m,content:'✨ ActivityMap invitation'}),null);
});

test('v81 exact-ID invitation requires the validated View callback',()=>{
  const m=makeMessage(),details=invitationCardDetails81(card(m),m);
  assert.equal(invitationQuickAction81(details,true,true),'view');
  assert.equal(invitationQuickAction81(details,true,false),'view');
  assert.equal(invitationQuickAction81(details,false,true),null);
  assert.equal(invitationQuickAction81(details,false,false),null);
});

test('v81 legacy invitation requires Find callback, not View',()=>{
  const m=makeMessage(false),details=invitationCardDetails81(card(m),m);
  assert.equal(invitationQuickAction81(details,true,true),'find');
  assert.equal(invitationQuickAction81(details,false,true),'find');
  assert.equal(invitationQuickAction81(details,true,false),null);
  assert.equal(invitationQuickAction81(details,false,false),null);
  assert.equal(invitationQuickAction81(null,true,true),null);
});

test('v81 filtered list adds location and schedule from verified loaded DM',()=>{
  assert.ok(chat.includes('invitationListSlice79.rows.map(item=>'));
  assert.ok(chat.includes('const details81=invitationCardDetails81(item,messageById.get(item.id));'));
  assert.ok(chat.includes('const action81=invitationQuickAction81(details81,!!onOpenActivity74,!!onFindActivity72);'));
  assert.ok(chat.includes('📅 {details81.when}'));
  assert.ok(chat.includes('📍 {details81.location}'));
  assert.ok(chat.includes("mine?'You sent':'Received'"));
});

test('v81 Jump and Explore actions are sibling accessible buttons, not nested',()=>{
  const start=chat.indexOf('return <View key={item.id}');
  const end=chat.indexOf('</View>;',start);
  const row=chat.slice(start,end);
  assert.ok(start>0&&end>start);
  assert.ok(row.includes('Jump to invitation: '));
  assert.ok(row.includes('style={styles.invitationMessageButton81}'));
  assert.ok(row.includes('focusInvitation79(item)'));
  assert.ok(row.includes('setInvitationListOpen79(false)'));
  assert.ok(row.includes('View invited event: '));
  assert.ok(row.includes('Find invited event: '));
  assert.ok(row.includes('style={styles.invitationEventButton81}'));
  // The source may be checked out with CRLF on Windows and LF on Unix.
  // Keep the actual sibling-element contract without relying on line endings.
  assert.match(row, /<\/Pressable>\s*\{action81&&<Pressable\b/);
});

test('v81 sibling-action assertion supports LF and Windows CRLF checkouts',()=>{
  const extract=source=>{
    const start=source.indexOf('return <View key={item.id}');
    const end=source.indexOf('</View>;',start);
    return source.slice(start,end);
  };
  const sibling=/<\/Pressable>\s*\{action81&&<Pressable\b/;
  assert.match(extract(chat.replace(/\r\n/g,'\n')),sibling);
  assert.match(extract(chat.replace(/\r?\n/g,'\r\n')),sibling);
});

test('v81 Explore tap revalidates the current message without joining',()=>{
  const start=chat.indexOf('const current=invitationCardDetails81(item,messageById.get(item.id));');
  const end=chat.indexOf('</Pressable>',start);
  const action=chat.slice(start,end);
  assert.ok(start>0&&end>start);
  assert.ok(action.includes('const nextAction=invitationQuickAction81(current,!!onOpenActivity74,!!onFindActivity72)'));
  assert.ok(action.includes("if(nextAction==='view'&&current&&onOpenActivity74)onOpenActivity74(current)"));
  assert.ok(action.includes("else if(nextAction==='find'&&current&&onFindActivity72)"));
  assert.ok(action.includes('onFindActivity72(current.title)'));
  assert.ok(!action.includes("'POST'"));
  assert.ok(!action.includes('/join'));
});

test('v81 exact-ID callback still checks fresh public availability',()=>{
  assert.ok(app.includes('findPublicInvitedActivity74(publicEvents,invitation.activityId,now)'));
  assert.ok(app.includes("api<Activity[]>('/activities')"));
  assert.ok(app.includes("openActivityDetails(found,'explore')"));
  assert.ok(chat.includes('Checks public Explore; does not reserve or join'));
});

test('v81 rows scroll in compact container and retain full-size tap targets',()=>{
  assert.ok(chat.includes('<ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled"'));
  assert.ok(chat.includes('invitationListScroll81:{maxHeight:288}'));
  assert.ok(chat.includes('invitationMessageButton81:{minHeight:44'));
  assert.ok(chat.includes('invitationEventButton81:{minHeight:44'));
  assert.ok(chat.includes('numberOfLines={1} style={styles.invitationInfoText81}'));
  assert.ok(chat.includes('invitationListRow79:{minHeight:50'));
});

test('v81 keeps v77 through v80, message search, and manual send',()=>{
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
  assert.ok(chat.includes('Search activity invitations by title'));
  assert.ok(chat.includes("(['all','received','sent'] as const).map(mode=>"));
  assert.ok(chat.includes('highlightSegments(message.content,searchText)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v81 helper never fetches, stores or modifies private messages',()=>{
  for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage','/join','setInterval('])
    assert.ok(!helper.includes(forbidden),forbidden);
  assert.ok(helper.includes('message.deleted_at!=null'));
  assert.ok(helper.includes('parseActivityInvitation72(message.content)'));
});

test('v81 JSX parses correctly after independent actions were added',()=>{
  const source=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const errors=source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n'));
  assert.deepEqual(errors,[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
