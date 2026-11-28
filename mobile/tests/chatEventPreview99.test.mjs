import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatEventPreview99} from '../chatEventPreview99.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatEventPreview99.ts');
const screen=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const activity=(other={})=>({
 id:'11111111-1111-4111-8111-111111111111',
 title:'Campus lacrosse',
 start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
 location_name:'Sejong sports field',status:'ACTIVE',...other,
});

test('v99 uses real loaded activity fields',()=>{
 const p=chatEventPreview99(activity());
 assert.equal(p.activityId,activity().id);
 assert.equal(p.title,'Campus lacrosse');
 assert.notEqual(p.schedule,'Schedule unavailable');
 assert.match(p.schedule,/–/);
 assert.equal(p.venue,'Sejong sports field');
 assert.equal(p.notice,null);
});
test('v99 no activity cannot fabricate an event card',()=>{
 for(const a of [null,undefined,{},false])assert.equal(chatEventPreview99(a),null);
});
test('v99 empty or nonstring id is rejected',()=>{
 for(const id of ['',null,undefined,42,{},'  '])
  assert.equal(chatEventPreview99(activity({id})),null);
});
test('v99 blank or malformed title is rejected',()=>{
 for(const title of ['',null,undefined,{},'  '])
  assert.equal(chatEventPreview99(activity({title})),null);
});
test('v99 titles are trimmed and bounded',()=>{
 assert.equal(chatEventPreview99(activity({title:'  Tennis  '})).title,'Tennis');
 assert.equal(chatEventPreview99(activity({title:'x'.repeat(250)})).title.length,120);
});
test('v99 missing or invalid start or end never invents a time',()=>{
 for(const change of [{start_at:null},{end_at:null},{start_at:'bad'},
  {end_at:'bad'},{start_at:undefined,end_at:undefined}]){
  assert.equal(chatEventPreview99(activity(change)).schedule,'Schedule unavailable');
 }
});
test('v99 non-increasing intervals do not pretend valid',()=>{
 for(const end_at of ['2026-11-20T10:00:00Z','2026-11-20T08:00:00Z'])
  assert.equal(chatEventPreview99(activity({end_at})).schedule,'Schedule unavailable');
});
test('v99 equivalent timezone offsets display the same instant',()=>{
 const a=chatEventPreview99(activity()).schedule;
 const b=chatEventPreview99(activity({start_at:'2026-11-20T19:00:00+09:00',
  end_at:'2026-11-20T21:00:00+09:00'})).schedule;
 assert.equal(a,b);
});
test('v99 missing location is unknown and never a fabricated venue',()=>{
 for(const location_name of ['',null,undefined,'   ',42])
  assert.equal(chatEventPreview99(activity({location_name})).venue,'Venue unavailable');
});
test('v99 long location is bounded',()=>{
 assert.equal(chatEventPreview99(activity({location_name:'x'.repeat(250)})).venue.length,160);
});
test('v99 cancellation notice is precise',()=>{
 assert.equal(chatEventPreview99(activity({status:'CANCELLED'})).notice,
  'This activity was cancelled.');
});
test('v99 completion notice is precise',()=>{
 assert.equal(chatEventPreview99(activity({status:'COMPLETED'})).notice,
  'This activity is completed.');
});
test('v99 unknown status never invents cancellation',()=>{
 for(const status of [null,undefined,'DELETED','ACTIVE'])
  assert.equal(chatEventPreview99(activity({status})).notice,null);
});
test('v99 helper does not mutate loaded metadata',()=>{
 const a=activity(),copy=JSON.stringify(a);
 chatEventPreview99(a);
 assert.equal(JSON.stringify(a),copy);
});
test('v99 helper contains no network, storage or membership bypass',()=>{
 for(const bad of ['fetch(','api(','axios','SecureStore','AsyncStorage',
  '/join','/members','/messages','request(','setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v99 card only appears for matching loaded activity and authorized chat screen',()=>{
 assert.ok(screen.includes('const eventPreview99=activity99&&activityId===activity99.id'));
 assert.ok(screen.includes('? chatEventPreview99(activity99):null;'));
 assert.ok(screen.includes('{!membersOpen && eventPreview99 && <View style={styles.eventCard99}>'));
});
test('v99 starts collapsed, opens only on tap and resets on event switch',()=>{
 assert.ok(screen.includes('const [eventCardOpen99,setEventCardOpen99]=useState(false)'));
 assert.ok(screen.includes('accessibilityState={{expanded:eventCardOpen99}}'));
 assert.ok(screen.includes('setEventCardOpen99(open=>!open)'));
 assert.ok(screen.includes('setEventCardOpen99(false);},[activityId]'));
});
test('v99 Details CTA is separate, optional and disabled during requests',()=>{
 const b=screen.indexOf('{!membersOpen && eventPreview99 && <View style={styles.eventCard99}>');
 const e=screen.indexOf('{!membersOpen && settingsOpen && groupSettings',b);
 const ui=screen.slice(b,e);
 assert.ok(b>0&&e>b);
 assert.ok(ui.includes('!!onOpenActivityDetails99 && <Pressable'));
 assert.ok(ui.includes('disabled={busy}'));
 assert.ok(ui.includes('onPress={onOpenActivityDetails99}'));
 assert.ok(ui.includes('View details ›'));
 assert.ok(!ui.includes('/join'));
});
test('v99 card renders verified model metadata and 44pt tap targets',()=>{
 for(const v of ['eventPreview99.title','eventPreview99.schedule',
  'eventPreview99.venue','eventPreview99.notice',
  'eventCardToggle99:{minHeight:44','eventCardDetails99:{minHeight:44'])
  assert.ok(screen.includes(v),v);
});
test('v99 both group chat entries supply their own activity metadata',()=>{
 assert.ok(app.includes('activity99={selected}'));
 assert.ok(joined.includes('activity99={activity}'));
 assert.ok(app.includes('onOpenActivityDetails99={()=>{'));
 assert.ok(joined.includes('onOpenActivityDetails99={onOpenActivityDetails99'));
});
test('v99 standalone chat opens Details and returns to its original route',()=>{
 for(const v of ["setGroupChatReturn99({accountId:userId,activityId,source:'standalone',",
  "returning99?.source==='standalone'&&token",
  'setJoinedChatOrigin(returning99.origin);',
  'setJoinedChatActivity(returning99.activity);',
  'setScreen(returning99.origin);'])
  assert.ok(app.includes(v),v);
});
test('v99 Detail-origin chat restores existing chat, not a new Join',()=>{
 assert.ok(app.includes("setGroupChatReturn99({accountId:userId,activityId:selected.id,source:'details',"));
 assert.ok(app.includes('origin:screen}'));
 assert.ok(app.includes("returning99?.source==='details'&&token&&chat"));
 assert.ok(app.includes('setScreen(returning99.origin);'));
 assert.ok(app.includes("setScreen('explore');"));
 assert.ok(app.includes('setChatOpen(true);'));
});
test('v99 return state requires matching account and event and is cleared',()=>{
 assert.ok(app.includes('groupChatReturn99?.accountId===userId&&'));
 assert.ok(app.includes('groupChatReturn99?.activityId===selected.id'));
 assert.ok(app.includes('setGroupChatReturn99(null);'));
});
test('v99 fresh details route cannot inherit previous chat return',()=>{
 const start=app.indexOf('function openActivityDetails(');
 const end=app.indexOf('function joinLeaveSelectedActivity()',start);
 assert.ok(app.slice(start,end).includes('setDirectReturn88(null);setGroupChatReturn99(null);'));
 assert.ok(app.includes('setJoinedChatActivity(null);setGroupChatReturn99(null);'));
});
test('v99 preserves member directory, chat search, send and old Back route',()=>{
 for(const v of ['onLoadMembers && <Pressable','onPress={sendSelectedReply}',
  'accessibilityLabel="Send message"','accessibilityLabel="Group settings"',
  "membersOpen?'Back to chat':'Members'"])
  assert.ok(screen.includes(v),v);
 assert.ok(app.includes('onOpenChat={openExploreChat227}'));
 assert.ok(app.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
});
test('v99 Typescript return guards never dereference a nullable route',()=>{
 const detail=app.slice(app.indexOf('backLabel={groupChatReturn99?.accountId'),
  app.indexOf('onJoinLeave={joinLeaveSelectedActivity}',app.indexOf('backLabel={groupChatReturn99?.accountId')));
 assert.equal(detail.split('groupChatReturn99?.activityId===selected.id').length-1,2);
 assert.ok(!detail.includes('groupChatReturn99.activityId===selected.id'));
 assert.ok(detail.includes('const returning99='));
});
test('v99 disabled Details style exists and is type-safe',()=>{
 assert.ok(screen.includes('styles.eventCardDisabled99'));
 assert.ok(screen.includes('eventCardDisabled99:{opacity:0.5}'));
 assert.ok(!screen.includes('styles.disabledButton'));
});

test('v99 standalone chat retains existing authenticated People API',()=>{
 // v118 intentionally gates the composer on a verified access snapshot.
 // The old if (chat) branch was replaced by if (verifiedChat118).
 const verifiedStart=joined.indexOf('if (verifiedChat118) {');
 const fallbackStart=joined.indexOf('return <View style={styles.fallback}>',verifiedStart);
 assert.ok(verifiedStart >= 0 && fallbackStart > verifiedStart,
   'authorized standalone chat branch must exist before the fallback');
 const body=joined.slice(verifiedStart,fallbackStart);
 assert.ok(body.includes('request<ChatMember[]>'));
 assert.ok(body.includes('/members'));
 assert.ok(!body.includes('/join'));
});
test('v99 new TS/TSX source still parses',()=>{
 for(const [name,body,kind] of [
  ['chatEventPreview99.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
