import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canInviteMyEvent87,prepareMyEventInvite87} from '../myEventsInvite87.ts';
import {parseActivityInvitation72} from '../activityInvitation72.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx'),panel=read('../MyEventsPanel.tsx');
const direct=read('../DirectChatPanel.tsx'),helper=read('../myEventsInvite87.ts');
const account='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const peer={user_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',display_name:'Test Friend'};
const eventId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const now=Date.parse('2026-11-18T09:00:00Z');
const activity={
 id:eventId,title:'Lacrosse Practice',location_name:'Campus Field',category:'Sports',
 start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
 status:'ACTIVE',registration_open:true,attendance_enabled:false,
};
const row={activity_id:eventId,left_at:null,attendance_status:'JOINED',
 checked_in_at:null,check_in_method:null,activity};
const current=changes=>({...row,...changes});
const evt=changes=>current({activity:{...activity,...changes}});

test('v87 current joined upcoming event is eligible',()=>{
 assert.equal(canInviteMyEvent87(row,now),true);
 assert.equal(prepareMyEventInvite87(row,peer,account,now)?.origin,'my-events');
});
test('v87 checked-in members stay eligible',()=>{
 assert.equal(canInviteMyEvent87(current({attendance_status:'CHECKED_IN'}),now),true);
});
test('v87 departed, missing and mismatched events cannot be invited',()=>{
 assert.equal(canInviteMyEvent87(current({left_at:'2026-11-18T05:00:00Z'}),now),false);
 assert.equal(canInviteMyEvent87(current({activity:null}),now),false);
 assert.equal(canInviteMyEvent87(current({activity_id:peer.user_id}),now),false);
});
test('v87 public event UUID and finite clock are mandatory',()=>{
 assert.equal(canInviteMyEvent87(evt({id:'fake-event'}),now),false);
 assert.equal(canInviteMyEvent87(row,NaN),false);
});
test('v87 expired, cancelled and malformed schedules cannot be shared',()=>{
 for(const changes of [{status:'CANCELLED'},{status:'COMPLETED'},
  {end_at:'2026-11-18T08:00:00Z'},{end_at:'invalid'},
  {start_at:'invalid'},{end_at:'2026-11-19T10:00:00Z'}])
  assert.equal(canInviteMyEvent87(evt(changes),now),false);
});
test('v87 missing registration flag is not guessed',()=>{
 assert.equal(canInviteMyEvent87(evt({registration_open:undefined}),now),false);
 assert.equal(canInviteMyEvent87(evt({registration_open:'yes'}),now),false);
 assert.equal(canInviteMyEvent87(evt({registration_open:false}),now),true);
});
test('v87 prepared DM contains real public ID without account credentials',()=>{
 const prepared=prepareMyEventInvite87(row,peer,account,now);
 assert.ok(prepared);
 assert.equal(prepared.accountId,account);
 assert.equal(prepared.peerId,peer.user_id);
 assert.equal(prepared.activityId,eventId);
 const parsed=parseActivityInvitation72(prepared.text);
 assert.equal(parsed?.activityId,eventId);
 assert.equal(parsed?.title,activity.title);
 assert.equal(parsed?.location,activity.location_name);
 assert.ok(!prepared.text.includes(account));
 assert.ok(!prepared.text.includes(peer.user_id));
 assert.ok(!/Bearer|access_token|refresh_token|https?:\/\//.test(prepared.text));
});
test('v87 registration closed is described accurately',()=>{
 const prepared=prepareMyEventInvite87(evt({registration_open:false}),peer,account,now);
 assert.ok(prepared);
 assert.match(prepared.text,/Registration is currently closed/);
 assert.doesNotMatch(prepared.text,/Check availability in ActivityMap before joining/);
});
test('v87 account identity cannot be fake',()=>{
 for(const bad of ['',null,'user@example.com','nickname','1234'])
  assert.equal(prepareMyEventInvite87(row,peer,bad,now),null);
});
test('v87 peer identity must be unique and safe',()=>{
 for(const bad of [{user_id:'invalid',display_name:'Friend'},
  {user_id:account,display_name:'Myself'},
  {user_id:peer.user_id,display_name:'   '},
  {user_id:peer.user_id,display_name:'x'.repeat(81)},null])
  assert.equal(prepareMyEventInvite87(row,bad,account,now),null);
});
test('v87 cannot invite from blank organizer metadata',()=>{
 assert.equal(prepareMyEventInvite87(evt({title:'\n'}),peer,account,now),null);
 assert.equal(prepareMyEventInvite87(evt({location_name:'\t'}),peer,account,now),null);
});
test('v87 source helper cannot auto-send, auto-friend, or auto-join',()=>{
 for(const forbidden of ['api(', 'fetch(', '/join', '/me/friends/action',
  'SecureStore','AsyncStorage','setInterval('])assert.ok(!helper.includes(forbidden),forbidden);
 assert.ok(helper.includes('buildActivityInvitation('));
 assert.ok(helper.includes('canShareActivity('));
});
test('v87 My Events card has eligible Invite friend action',()=>{
 assert.ok(panel.includes('canInviteMyEvent87(p,Date.now())'));
 assert.ok(panel.includes('Invite friend to event:'));
 assert.ok(panel.includes('no message is sent automatically'));
 assert.ok(panel.includes('setInviteEvent87(p.activity_id);'));
});
test('v87 authenticated friend picker is reused instead of public user search',()=>{
 assert.ok(panel.includes('import ActivityInvitePicker70'));
 assert.ok(panel.includes('token={inviteToken87}'));
 assert.ok(panel.includes('onClose={()=>setInviteEvent87(null)}'));
 assert.ok(panel.includes('onInviteFriend87(selected87,peer)'));
 assert.ok(panel.includes('groups.upcoming.find(row=>row.activity_id===inviteEvent87)'));
});
test('v87 App opens unsent private DM preview, not a send endpoint',()=>{
 assert.ok(app.includes('prepareMyEventInvite87(row,peer,userId,Date.now())'));
 assert.ok(app.includes('setInviteIntent70(prepared)'));
 assert.ok(app.includes('setDirectPeer(peer);'));
 assert.ok(direct.includes('Activity invitation · preview only'));
 assert.ok(direct.includes('Nothing has been sent.'));
 assert.ok(direct.includes('Insert activity invitation into empty draft'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
});
test('v87 selected=null does not lose the intended preview, Back returns My Events',()=>{
 assert.ok(app.includes('inviteIntent70.peerId===directPeer.user_id?inviteIntent70.text:undefined'));
 assert.ok(app.includes("inviteIntent70?.origin==='my-events'"));
 assert.ok(app.includes("setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack)"));
});
test('v87 original Activity Details intent preserves its own Back behavior',()=>{
 assert.ok(app.includes("activityId:selected.id,text,origin:'details'"));
 assert.ok(app.includes("inviteIntent70?.activityId===selected?.id"));
});
test('v87 account switch and peer mismatch cannot show old invitation',()=>{
 assert.ok(app.includes('inviteIntent70?.accountId===userId'));
 assert.ok(app.includes('inviteIntent70.peerId===directPeer.user_id'));
 assert.ok(app.includes('setInviteIntent70(null);'));
 assert.ok(app.includes('key={userId}'));
});
test('v87 App, My Events and Direct Chat still parse as TSX',()=>{
 for(const [name,code] of [['App.tsx',app],['MyEventsPanel.tsx',panel],
  ['DirectChatPanel.tsx',direct]]){
  const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
