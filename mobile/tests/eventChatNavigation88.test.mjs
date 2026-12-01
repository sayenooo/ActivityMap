import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {buildActivityInvitation} from '../activityShare.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {eventChatShortcut88,canReturnToPrivateChat88} from '../eventChatNavigation88.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx'),chat=read('../DirectChatPanel.tsx');
const helper=read('../eventChatNavigation88.ts'),details=read('../ActivityDetailsPanel.tsx');
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const friend='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const idA='11111111-1111-4111-8111-111111111111';
const idB='22222222-2222-4222-8222-222222222222';
const msgA='33333333-3333-4333-8333-333333333333';
const msgB='44444444-4444-4444-8444-444444444444';
const now=Date.parse('2026-11-18T09:00:00Z');
const event=(id,title)=>({
 id,title,location_name:'Campus Field',
 start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
 status:'ACTIVE',registration_open:true,
});
const invite=(id,title)=>buildActivityInvitation(event(id,title),now);
const row=(id,content,sent_at='2026-11-18T10:00:00Z',extra={})=>({
 id,sender_id:friend,content,sent_at,read_at:null,deleted_at:null,...extra,
});
const source=(messages,draft)=>eventChatShortcut88(draft,listChatInvitations78(messages),messages);

test('v88 explicit unsent event preview remains first choice',()=>{
 const messages=[row(msgA,invite(idA,'Hiking'))];
 const result=source(messages,invite(idB,'Yoga'));
 assert.equal(result?.activityId,idB);
 assert.equal(result?.source,'draft');
 assert.equal(result?.title,'Yoga');
});
test('v88 newest known private invitation works without an invite preview',()=>{
 const rows=[
  row(msgB,invite(idB,'Chess'),'2026-11-18T10:50:00Z'),
  row(msgA,invite(idA,'Lacrosse'),'2026-11-18T10:00:00Z'),
 ];
 const result=source(rows,undefined);
 assert.equal(result?.activityId,idB);
 assert.equal(result?.source,'conversation');
 assert.equal(result?.title,'Chess');
});
test('v88 legacy text-only invitation remains handled by original Find route',()=>{
 const rows=[row(msgA,buildActivityInvitation(event(undefined,'No ID'),now))];
 assert.equal(source(rows,undefined),null);
});
test('v88 ignores ordinary private text, not changing chat content',()=>{
 const rows=[row(msgA,'hello world')];
 assert.equal(source(rows,undefined),null);
 assert.equal(rows[0].content,'hello world');
});
test('v88 deleted message cannot become a top event shortcut',()=>{
 const rows=[row(msgA,invite(idA,'Old'),'2026-11-18T10:00:00Z'),
  row(msgB,invite(idB,'Deleted'),'2026-11-18T11:00:00Z',
   {deleted_at:'2026-11-18T12:00:00Z'})];
 assert.equal(source(rows,undefined)?.activityId,idA);
});
test('v88 edits invalidate stale indexed card even if title matches',()=>{
 const old=row(msgA,invite(idA,'Before'));
 const cards=listChatInvitations78([old]);
 const updated={...old,content:invite(idB,'After')};
 assert.equal(eventChatShortcut88(undefined,cards,[updated]),null);
});
test('v88 a replaced ID cannot resurrect a cached event shortcut',()=>{
 const old=row(msgA,invite(idA,'Same title'));
 const cards=listChatInvitations78([old]);
 const updated={...old,content:invite(idB,'Same title')};
 assert.equal(eventChatShortcut88(undefined,cards,[updated]),null);
});
test('v88 invalid direct-message timestamps cannot become a shortcut',()=>{
 assert.equal(source([row(msgA,invite(idA,'Bad date'),'invalid')],undefined),null);
});
test('v88 recent messages are bounded to the latest 100',()=>{
 const messages=new Array(101).fill(null).map((_,i)=>
  row(i===0?msgA:msgB,'hi'));
 assert.equal(eventChatShortcut88(undefined,[],messages),null);
 assert.equal(eventChatShortcut88(undefined,new Array(101).fill({}),[]),null);
});
test('v88 malformed draft and corrupt collection fail safely',()=>{
 assert.equal(eventChatShortcut88('invalid',null,null),null);
 assert.equal(eventChatShortcut88(null,{},{}),null);
 assert.equal(source([],invite('bad uuid','Fake')),null);
});
test('v88 a malicious fake title with injected lines is not a shortcut',()=>{
 const bad=invite(idA,'Chess').replace('Chess','Chess\nextra');
 assert.equal(source([row(msgA,bad)],undefined),null);
});
test('v88 valid context returns only to the exact same account, peer and event',()=>{
 const context={accountId:owner,activityId:idA,
  peer:{user_id:friend,display_name:'Test Friend'}};
 assert.equal(canReturnToPrivateChat88(context,owner,idA),true);
 assert.equal(canReturnToPrivateChat88(context,friend,idA),false);
 assert.equal(canReturnToPrivateChat88(context,owner,idB),false);
});
test('v88 cross-account, self peer, missing peer and invalid UUID fail closed',()=>{
 const base={accountId:owner,activityId:idA,
  peer:{user_id:friend,display_name:'Friend'}};
 for(const ctx of [null,undefined,
  {...base,accountId:'bad'}, {...base,activityId:'bad'},
  {...base,peer:{user_id:owner,display_name:'Self'}},
  {...base,peer:{user_id:'unknown',display_name:'User'}},
  {...base,peer:{user_id:friend,display_name:' '}},
  {...base,peer:{user_id:friend,display_name:'X'.repeat(81)}}]){
  assert.equal(canReturnToPrivateChat88(ctx,owner,idA),false);
 }
});
test('v88 private chat shortcut is a separate accessible 44pt action',()=>{
 assert.ok(chat.includes('eventShortcut88&&onOpenActivity74&&<View style={styles.eventReturn88}>'));
 assert.ok(chat.includes('View shared event:'));
 assert.ok(chat.includes('Shared event · Verify availability in Explore'));
 assert.ok(chat.includes('View event ›'));
 assert.ok(chat.includes('eventReturnButton88:{minHeight:44,minWidth:94'));
});
test('v88 tap revalidates the exact loaded event, does not auto join or send',()=>{
 assert.ok(chat.includes('const current88=eventChatShortcut88('));
 assert.ok(chat.includes('invitationDraft70,listChatInvitations78(messages),messages)'));
 assert.ok(chat.includes('if(current88?.activityId!==eventShortcut88.activityId)return;'));
 assert.ok(chat.includes('onOpenActivity74(current88);'));
 // Find the actual authenticated View event shortcut, not the first label
 // in the whole file. New memoized message components precede the screen.
 const anchor=chat.indexOf(
  '!searchOpen&&eventShortcut88&&onOpenActivity74&&<View style={styles.eventReturn88}>');
 assert.ok(anchor>=0,'Verified event shortcut must exist');
 const start=chat.indexOf('<Pressable accessibilityRole="button"',anchor);
 const end=chat.indexOf('</Pressable>',start);
 assert.ok(start>anchor&&end>start,'Inspect only the View event action');
 const action=chat.slice(start,end);
 assert.ok(action.includes('if(current88?.activityId!==eventShortcut88.activityId)return;'));
 assert.ok(action.includes('onOpenActivity74(current88);'));
 assert.ok(!action.includes('/join'));
 assert.ok(!action.includes('void send()'));
 assert.ok(!action.includes("api<"));
});
test('v88 App fresh public event check remains source of truth',()=>{
 const start=app.indexOf('onOpenActivity74={invitation=>');
 const end=app.indexOf('onRead=',start);
 const cb=app.slice(start,end);
 assert.ok(cb.includes("api<Activity[]>('/activities')"));
 assert.ok(cb.includes("findPublicInvitedActivity74(publicEvents,invitation.activityId,now)"));
 assert.ok(cb.includes('sessionEpoch.current.isCurrent(generation)'));
 assert.ok(cb.includes('eventOpenRequest88.current!==requestId88'));
 assert.ok(cb.includes("openActivityDetails(found,'explore')"));
 assert.ok(!cb.includes("'/join'"));
});
test('v88 Back from verified event returns to the exact original DM',()=>{
 assert.ok(app.includes('setDirectReturn88({accountId:originAccount88,'));
 assert.ok(app.includes('activityId:found.id,peer:originPeer88}'));
 assert.ok(app.includes("? 'Back to private chat'")||
  app.includes("?'Back to private chat'"));
 assert.ok(app.includes('canReturnToPrivateChat88(directReturn88,userId,selected.id)'));
 assert.ok(app.includes("if(returning88){setDirectPeer(returning88.peer);setScreen('chats');}"));
});
test('v88 old Explore, My Events and organizer Back destinations remain',()=>{
 assert.ok(app.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
 assert.ok(app.includes("detailsOrigin === 'joined' ? 'Back to My Events'"));
 assert.ok(app.includes("detailsOrigin === 'organize' ? 'Back to Organize'"));
 assert.ok(app.includes("detailsOrigin === 'calendar' ? 'Back to Calendar'"));
});
test('v88 opening another event clears stale return context',()=>{
 const begin=app.indexOf('function openActivityDetails(');
 const end=app.indexOf('function joinLeaveSelectedActivity()',begin);
 assert.ok(app.slice(begin,end).includes('setDirectReturn88(null);'));
});
test('v88 user switch, login and full sign out clear private navigation',()=>{
 assert.ok(app.includes('setInviteIntent70(null);setDirectReturn88(null);'));
 assert.ok(app.includes('setDirectPeer(null);setDirectReturn88(null);'));
 assert.ok(app.includes('eventOpenRequest88.current++;'));
 const detailsBack=app.slice(
  app.indexOf('onBack={() => {',app.indexOf('<ActivityDetailsPanel')),
  app.indexOf('onJoinLeave={joinLeaveSelectedActivity}',app.indexOf('<ActivityDetailsPanel')));
 assert.ok(detailsBack.includes('setDirectReturn88(null);'));
 assert.ok(detailsBack.includes('setSelected(null);'));
 assert.ok(detailsBack.includes("if(returning88){setDirectPeer(returning88.peer);setScreen('chats');}"));
 assert.ok(detailsBack.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
});
test('v88 DM Back or Find cancels an in-flight private event lookup',()=>{
 const index=app.indexOf('<DirectChatPanel');
 const back=app.slice(app.indexOf('onBack={() => {',index),
  app.indexOf('onFindActivity72=',index));
 const find=app.slice(app.indexOf('onFindActivity72=',index),
  app.indexOf('onOpenActivity74=',index));
 assert.ok(back.includes('eventOpenRequest88.current++;'));
 assert.ok(find.includes('eventOpenRequest88.current++;'));
});
test('v88 helper is read-only and does not persist, send or join',()=>{
 for(const bad of ['fetch(', 'api(', 'AsyncStorage','SecureStore',
  '/join', '/me/direct-messages/', 'setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v88 private chat and app still parse as TSX',()=>{
 for(const [name,body] of [['App.tsx',app],['DirectChatPanel.tsx',chat],
  ['ActivityDetailsPanel.tsx',details]]){
  const tree=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
