import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {postJoinChat97} from '../postJoinChat97.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../postJoinChat97.ts');
const panel=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const membership=(change={})=>({
 activity_id:'event-a',left_at:null,attendance_status:'JOINED',
 checked_in_at:null,check_in_method:null,...change,
});
const chat=(change={})=>({
 status:'ACTIVE',closes_at:'2026-11-21T10:00:00Z',...change,
});
const model=(p=membership(),ready=true,signed=true,organizer=false,
 access=chat(),busy=false,id='event-a')=>
 postJoinChat97(id,p,ready,signed,organizer,access,busy);

test('v97 confirmed member and authorized chat have a usable action',()=>{
 assert.deepEqual(model(),{
  kind:'ready',title:'Your group is ready',
  description:'Meet the other participants in the event chat.',
  canOpen:true,buttonLabel:'Open group chat',
 });
});
test('v97 chat READ_ONLY remains readable without promising sending',()=>{
 assert.deepEqual(model(membership(),true,true,false,chat({status:'READ_ONLY'})),{
  kind:'read-only',
  title:'Group chat is read-only',
  description:'You can review the conversation, but sending messages is unavailable.',
  canOpen:true,buttonLabel:'Read group chat',
 });
});
test('v97 joined but chat not yet verified shows waiting without an action',()=>{
 const r=model(membership(),true,true,false,null);
 assert.equal(r.kind,'checking');
 assert.equal(r.canOpen,false);
 assert.equal(r.buttonLabel,null);
 assert.match(r.description,/server/);
});
test('v97 busy join flow does not claim stable chat access',()=>{
 const r=model(membership(),true,true,false,chat(),true);
 assert.equal(r.kind,'checking');
 assert.equal(r.canOpen,false);
});
test('v97 signed-out visitor cannot see private chat action',()=>{
 assert.equal(model(membership(),true,false).kind,'hidden');
});
test('v97 checking membership hides stale chat state',()=>{
 assert.equal(model(membership(),false).kind,'hidden');
});
test('v97 organizer does not masquerade as a joined participant',()=>{
 assert.equal(model(membership(),true,true,true).kind,'hidden');
});
test('v97 missing server membership hides private actions',()=>{
 assert.equal(model(null).kind,'hidden');
});
test('v97 departed participant loses the extra shortcut',()=>{
 assert.equal(model(membership({left_at:'2026-11-19T10:00:00Z'})).kind,'hidden');
});
test('v97 a different activity cannot inherit previous private chat',()=>{
 assert.equal(model(membership({activity_id:'event-b'})).kind,'hidden');
});
test('v97 empty or missing event identifier cannot reveal chat',()=>{
 // Call the production function directly: the model() test helper uses a
 // default ID for undefined and would otherwise hide this edge case.
 for(const id of ['', '   ', null, undefined, 42]){
  assert.equal(postJoinChat97(id,membership(),true,true,false,chat(),false).kind,'hidden');
 }
});
test('v97 checked-in members retain authorized chat',()=>{
 assert.equal(model(membership({attendance_status:'CHECKED_IN'})).kind,'ready');
});
test('v97 forged attendance status fails closed',()=>{
 for(const status of ['LEFT','PENDING',undefined,'CHECKED_IN ',null]){
  assert.equal(model(membership({attendance_status:status})).kind,'hidden');
 }
});
test('v97 unknown chat states remain nonclickable',()=>{
 for(const status of ['UNKNOWN','CLOSED',undefined,null,'ACTIVE ']){
  const result=model(membership(),true,true,false,chat({status}));
  assert.equal(result.kind,'checking');
  assert.equal(result.canOpen,false);
 }
});
test('v97 pure helper does not mutate membership or chat',()=>{
 const p=membership(),c=chat(),before=JSON.stringify([p,c]);
 model(p,true,true,false,c);
 assert.equal(JSON.stringify([p,c]),before);
});
test('v97 new CTA is in hero between readiness and existing shortcuts',()=>{
 const before=panel.indexOf('<View style={[styles.joinReadiness96,');
 const action=panel.indexOf("postJoin97.kind!=='hidden'");
 const after=panel.indexOf('<View style={styles.heroShortcuts66}>');
 assert.ok(before>0&&action>before&&after>action);
});
test('v97 chat action is gated by confirmed authorization',()=>{
 const start=panel.indexOf("postJoin97.kind!=='hidden'");
 const end=panel.indexOf('<View style={styles.heroShortcuts66}>',start);
 const actions=panel.slice(start,end);
 assert.ok(actions.includes('postJoin97.canOpen && <Pressable'));
 assert.ok(actions.includes('onPress={openCurrentChat307}'));
 assert.ok(actions.includes('postJoin97.buttonLabel'));
 assert.ok(actions.includes('postJoin97.description'));
});
test('v97 My Events shortcut is independent and disabled on busy',()=>{
 const start=panel.indexOf("postJoin97.kind!=='hidden'");
 const end=panel.indexOf('<View style={styles.heroShortcuts66}>',start);
 const actions=panel.slice(start,end);
 assert.ok(actions.includes('!!onOpenMyEvents97 && <Pressable'));
 assert.ok(actions.includes('onPress={onOpenMyEvents97} disabled={busy}'));
 assert.equal(actions.split('<Pressable ').length-1,2);
 assert.equal(actions.split('</Pressable>').length-1,2);
});
test('v97 My Events navigation verifies current account and event membership',()=>{
 const start=app.indexOf('onOpenMyEvents97={() => {');
 const end=app.indexOf('onOpenMembers67={() => {',start);
 assert.ok(start>0&&end>start);
 const actions=app.slice(start,end);
 for(const value of ['!token||!userId||!selected||!membershipReady||busy',
  '!membership||membership.activity_id!==selected.id','membership.left_at!==null',
  "'JOINED','CHECKED_IN'",'setSelected(null);',"setScreen('joined');"])
  assert.ok(actions.includes(value),value);
 assert.ok(!actions.includes('/join'));
});
test('v97 existing sticky Chat and Join/Leave remain intact',()=>{
 for(const value of ["chatAvailable = canShowChat(joined, organizer, chat?.status==='ACTIVE') && chatWindowOpen300",
  'accessibilityLabel="Open activity chat"','onPress={openCurrentChat307} disabled={busy}',
  'onPress={joinOrConfirmLeave}',"Alert.alert('Leave this activity?'"])
  assert.ok(panel.includes(value),value);
 assert.ok(app.includes('onOpenChat={openExploreChat227}'));
});
test('v97 server remains the chat and membership source of truth',()=>{
 for(const value of ['chat-access','participation','setMembership(updated)',
  'selectedEventId.current === eventId'])
  assert.ok(app.includes(value),value);
 assert.ok(app.includes(': chatOpen && selected && verifiedChat229 && token'));
});
test('v97 accessible 44 point targets fit small iPhone screens',()=>{
 assert.ok(panel.includes('postJoinChatButton97:{flex:1.5,minWidth:138,minHeight:44'));
 assert.ok(panel.includes('postJoinMyEventsButton97:{flex:1,minWidth:99,minHeight:44'));
 assert.ok(panel.includes('postJoinActions97:{flexDirection:'));
});
test('v97 helper does not request or store private data',()=>{
 for(const value of ['fetch(', 'api(', 'axios','SecureStore','AsyncStorage',
   'setInterval(','expo-location','/join','/messages'])
  assert.ok(!helper.includes(value),value);
});
test('v97 all updated TypeScript source files still parse',()=>{
 for(const [name,content,kind] of [
   ['postJoinChat97.ts',helper,ts.ScriptKind.TS],
   ['ActivityDetailsPanel.tsx',panel,ts.ScriptKind.TSX],
   ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,'\n')),[],name);
 }
});
