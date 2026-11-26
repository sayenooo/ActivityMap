import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {activityJoinReadiness96} from '../activityJoinReadiness96.ts';
import {activityJoinJourney} from '../activityJoinJourney39.ts';
import {canJoinActivity} from '../activityDetails.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const panel=read('../ActivityDetailsPanel.tsx');
const helper=read('../activityJoinReadiness96.ts');
const app=read('../App.tsx');
const now=Date.parse('2026-11-19T10:00:00Z');
const event=(change={})=>({
 id:'11111111-1111-4111-8111-111111111111',
 organizer_id:'33333333-3333-4333-8333-333333333333',
 title:'Campus lacrosse',description:'Meetup',category:'Sports',
 location_name:'Campus',latitude:37.55,longitude:127.07,
 start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T11:00:00Z',
 status:'ACTIVE',registration_open:true,attendance_enabled:true,capacity:12,
 ...change,
});
const member=(change={})=>({
 activity_id:'11111111-1111-4111-8111-111111111111',
 left_at:null,attendance_status:'JOINED',checked_in_at:null,check_in_method:null,
 ...change,
});
const model=(data,participation=null,ready=true,signedIn=true,organizer=false,busy=false,at=now)=>
 activityJoinReadiness96(data,
  activityJoinJourney(data,participation,ready,signedIn,organizer,at),busy,at);

test('v96 guest is informed sign-in is required, without fake joined state',()=>{
 const r=model(event(),null,false,false);
 assert.equal(r.title,'Sign in to participate');
 assert.equal(r.tone,'neutral');
 assert.match(r.footerHint,/Sign in/);
 assert.ok(!/confirmed|joined/i.test(r.description));
});
test('v96 server membership loading never promises a spot',()=>{
 const r=model(event(),null,false,true);
 assert.equal(r.title,'Checking participation');
 assert.equal(r.tone,'neutral');
 assert.match(r.description,/server/);
 assert.ok(!/your place is confirmed/i.test(r.footerHint));
});
test('v96 organizer sees Manage instruction rather than Join',()=>{
 const r=model(event(),null,true,true,true);
 assert.equal(r.title,'You are the organizer');
 assert.equal(r.tone,'confirmed');
 assert.ok(r.description.includes('Organize'));
 assert.ok(r.footerHint.includes('instead of joining'));
});
test('v96 signed-in eligible event offers a request, not a reservation guarantee',()=>{
 const r=model(event());
 assert.deepEqual(r,{
  title:'Ready to request a place',tone:'ready',
  description:'Review the time and meeting place, then tap Join activity below.',
  footerHint:'The server confirms registration and capacity after you tap Join.',
 });
 assert.equal(canJoinActivity(event(),now),true);
});
test('v96 join in flight replaces ready state with waiting, not confirmation',()=>{
 const r=model(event(),null,true,true,false,true);
 assert.equal(r.title,'Updating participation…');
 assert.equal(r.tone,'neutral');
 assert.match(r.footerHint,/server response/i);
});
test('v96 verified active membership gets confirmed status',()=>{
 const r=model(event(),member());
 assert.equal(r.title,'Your place is confirmed');
 assert.equal(r.tone,'confirmed');
 assert.match(r.description,/verified by the server/);
 assert.match(r.footerHint,/Leaving requires confirmation/);
});
test('v96 checked-in membership remains confirmed independent of registration',()=>{
 const data=event({registration_open:false});
 const checked=member({attendance_status:'CHECKED_IN',checked_in_at:'2026-11-19T10:00:00Z'});
 assert.equal(model(data,checked).title,'Your place is confirmed');
});
test('v96 departed member is no longer treated as confirmed',()=>{
 const left=member({left_at:'2026-11-19T08:00:00Z'});
 const r=model(event(),left);
 assert.equal(r.title,'Ready to request a place');
});
test('v96 pending server response never pretends a new join succeeded',()=>{
 const r=model(event(),member(),true,true,false,true);
 assert.equal(r.title,'Updating participation…');
 assert.notEqual(r.tone,'confirmed');
});
test('v96 cancelled event explains why Join is unavailable',()=>{
 const r=model(event({status:'CANCELLED'}));
 assert.equal(r.title,'Event cancelled');
 assert.equal(r.tone,'warning');
 assert.match(r.footerHint,/disabled/);
});
test('v96 completed event explains why Join is unavailable',()=>{
 const r=model(event({status:'COMPLETED'}));
 assert.equal(r.title,'Event completed');
 assert.equal(r.tone,'warning');
 assert.match(r.description,/completed/);
});
test('v96 registration closed explains disabled Join clearly',()=>{
 const r=model(event({registration_open:false}));
 assert.equal(r.title,'Registration closed');
 assert.equal(r.tone,'warning');
 assert.match(r.footerHint,/registration is closed/);
});
test('v96 event end is exclusive; no join request at end instant',()=>{
 const e=event(),end=Date.parse(e.end_at);
 assert.equal(model(e,null,true,true,false,false,end-1).title,'Event started');
 assert.equal(model(e,null,true,true,false,false,end).title,'Event ended');
 assert.equal(model(e,null,true,true,false,false,end+1).title,'Event ended');
});
test('v96 malformed end time or invalid clock fails closed',()=>{
 for(const e of [event({end_at:'bad'}),event({end_at:''})]){
  assert.equal(model(e).title,'Schedule unavailable');
 }
 for(const at of [NaN,Infinity,-Infinity]){
  assert.equal(model(event(),null,true,true,false,false,at).title,'Schedule unavailable');
 }
});
test('v96 unrecognized runtime status cannot be classified as ready',()=>{
 const e=event({status:'OTHER'});
 const r=model(e);
 assert.equal(r.title,'Registration unavailable');
 assert.equal(r.tone,'warning');
});
test('v96 unrecognized registration flag never promises confirmation',()=>{
 for(const value of [undefined,null,'true',1]){
  const r=model(event({registration_open:value}));
  assert.notEqual(r.title,'Ready to request a place');
 }
});
test('v96 helper never mutates event data or membership source',()=>{
 const e=event(),p=member(),before=JSON.stringify([e,p]);
 model(e,p);
 assert.equal(JSON.stringify([e,p]),before);
});
test('v96 hero status stays above calendar/share shortcuts and without new buttons',()=>{
 const status=panel.indexOf('<View style={[styles.joinReadiness96,');
 const shortcuts=panel.indexOf('<View style={styles.heroShortcuts66}>');
 const journey=panel.indexOf('<Text style={styles.cardTitle}>Your participation</Text>');
 assert.ok(status>0&&shortcuts>status&&journey>shortcuts);
 // v97 inserts separate chat actions between this read-only v96 status
 // and the old hero shortcuts. Check only the v96 status card itself.
 const readinessEnd=panel.indexOf('</View>',status);
 assert.ok(readinessEnd>status&&readinessEnd<shortcuts);
 const ui=panel.slice(status,readinessEnd);
 assert.ok(ui.includes('{readiness96.title}'));
 assert.ok(ui.includes('{readiness96.description}'));
 assert.equal((ui.match(/<Pressable/g)||[]).length,0);
});
test('v96 readiness maps warning, ready, confirmed to distinct subtle card styles',()=>{
 for(const value of ["readiness96.tone==='ready'&&styles.joinReadinessReady96",
  "readiness96.tone==='confirmed'&&styles.joinReadinessConfirmed96",
  "readiness96.tone==='warning'&&styles.joinReadinessWarning96"])
  assert.ok(panel.includes(value),value);
});
test('v96 sticky footer explains outcome without replacing original Join button',()=>{
 const start=panel.indexOf('<View style={styles.actions}>');
 const end=panel.indexOf('  </View>;',start);
 const actions=panel.slice(start,end);
 assert.ok(actions.includes('onPress={joinOrConfirmLeave}'));
 assert.ok(actions.includes('disabled={busy || (joined ? !canLeave : !canJoin)}'));
 assert.ok(actions.includes('readiness96.footerHint'));
 assert.ok(actions.includes('accessibilityLiveRegion="polite"'));
 assert.ok(actions.includes('onPress={openCurrentChat307}'));
});
test('v96 original departure dialog and server-authorized join remain unchanged',()=>{
 for(const value of ["if (busy || !token || !userId || !membershipReady || organizer) return;",
  "if (!canJoinActivity(activity, Date.now())) {",
  "onJoinLeave();","Alert.alert('Leave this activity?'",
  "onPress: () => onLeaveConfirmed(activity.id)"])
  assert.ok(panel.includes(value),value);
 assert.ok(app.includes("await api(\`/activities/\${eventId}/join\`, token, wasJoined ? 'DELETE' : 'POST')"));
});
test('v96 no new fetch, credentials, permission or backend mutation',()=>{
 for(const bad of ['fetch(', 'api(', 'axios','SecureStore','AsyncStorage',
   'expo-location','requestForegroundPermissions','setInterval(','/join'])
  assert.ok(!helper.includes(bad),bad);
});
test('v96 accessible text has no false attendance or remaining capacity',()=>{
 assert.ok(panel.includes('readiness96.footerHint'));
 for(const bad of ['spots left','guaranteed seats','attending now','reserved place'])
  assert.ok(!helper.includes(bad),bad);
});
test('v96 existing hero, navigation, share, calendar, check-in and chat are retained',()=>{
 for(const value of ['overview66.dateLabel','overview66.durationLabel',
  'Quick directions to activity','Add activity to Google Calendar',
  'Share activity invitation','Open activity chat','Arrival confirmed',
  'membership?.attendance_status','canShowChat(joined, organizer, chat?.status===\'ACTIVE\') && chatWindowOpen300'])
  assert.ok(panel.includes(value),value);
});
test('v96 helper and detail panel still parse as TS/TSX',()=>{
 for(const [name,source,kind] of [
  ['activityJoinReadiness96.ts',helper,ts.ScriptKind.TS],
  ['ActivityDetailsPanel.tsx',panel,ts.ScriptKind.TSX]]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,'\n')),[],name);
 }
});
