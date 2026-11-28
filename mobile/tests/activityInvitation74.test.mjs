import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildActivityInvitation} from '../activityShare.ts';
import {parseActivityInvitation72} from '../activityInvitation72.ts';
import {isPublicActivityId74,findPublicInvitedActivity74,
  PUBLIC_EVENT_ID_PREFIX74} from '../activityInvitation74.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const chat=read('../DirectChatPanel.tsx');
const share=read('../activityShare.ts');
const parser=read('../activityInvitation72.ts');
const chrome132=read('../directMessageChrome132.ts');
const idA='11111111-1111-4111-8111-111111111111';
const idB='22222222-2222-4222-8222-222222222222';
const NOW=Date.parse('2026-11-18T09:00:00Z');
const event=(id=idA,changes={})=>({
  id,title:'Campus Walk',location_name:'Main Gate',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',registration_open:true,
  ...changes,
});

test('v74 includes a public UUID for new invitations without a token or fake link',()=>{
  const value=buildActivityInvitation(event(),NOW);
  assert.equal(value.split('\n').length,9);
  assert.ok(value.endsWith(PUBLIC_EVENT_ID_PREFIX74+idA));
  assert.doesNotMatch(value,/https?:\/\//);
  assert.doesNotMatch(value,/access_token|organizer_id|chat_id/);
  assert.equal(parseActivityInvitation72(value)?.activityId,idA);
});

test('v74 preserves the exact old eight-line invitation format when ID is absent',()=>{
  const {id,...legacy}=event();
  const value=buildActivityInvitation(legacy,NOW);
  assert.equal(value.split('\n').length,8);
  assert.deepEqual(parseActivityInvitation72(value),{
    title:'Campus Walk',
    location:'Main Gate',
    when:parseActivityInvitation72(value)?.when,
  });
});

test('v74 invalid IDs never get appended to invitations',()=>{
  for(const id of ['../../secret','token: abc','a'.repeat(100),'a\nb',null,undefined]){
    const value=buildActivityInvitation(event(id,{id}),NOW);
    assert.equal(value.split('\n').length,8);
    assert.equal(parseActivityInvitation72(value)?.activityId,undefined);
  }
});

test('v74 parser recognizes canonical UUID regardless of hex case',()=>{
  const uppercase=idA.toUpperCase();
  const value=buildActivityInvitation(event(uppercase),NOW);
  assert.equal(parseActivityInvitation72(value)?.activityId,idA);
  assert.equal(isPublicActivityId74(uppercase),true);
});

test('v74 unexpected extra lines cannot masquerade as an invitation ID',()=>{
  const base=buildActivityInvitation(event(),NOW);
  for(const bad of [
    base+'\njoin automatically',
    base.replace(idA,'x'.repeat(36)),
    base.replace(PUBLIC_EVENT_ID_PREFIX74,'ActivityMap secret token: '),
    base.replace(idA,'../'+idA),
    base.replace(idA,'\u0000'+idA),
  ])assert.equal(parseActivityInvitation72(bad),null);
});

test('v74 duplicate titles resolve to only the matching public ID',()=>{
  const rows=[event(idB),event(idA)];
  assert.equal(findPublicInvitedActivity74(rows,idA,NOW)?.id,idA);
  assert.equal(findPublicInvitedActivity74(rows,idB,NOW)?.id,idB);
});

test('v74 never falls back from missing ID to same title, place or time',()=>{
  const rows=[event(idB)];
  assert.equal(findPublicInvitedActivity74(rows,idA,NOW),null);
});

test('v74 resolved ID is denied for cancelled, completed or expired events',()=>{
  for(const bad of [
    event(idA,{status:'CANCELLED'}),
    event(idA,{status:'COMPLETED'}),
    event(idA,{end_at:'2026-11-18T08:00:00Z'}),
    event(idA,{end_at:'broken'}),
  ])assert.equal(findPublicInvitedActivity74([bad],idA,NOW),null);
});

test('v74 fails closed on unknown IDs, repeated IDs and unusable data',()=>{
  assert.equal(findPublicInvitedActivity74([event(),event()],idA,NOW),null);
  for(const value of ['',null,'idA','x'.repeat(36),'00000000-not-a-uuid']){
    assert.equal(findPublicInvitedActivity74([event()],value,NOW),null);
  }
  assert.equal(findPublicInvitedActivity74([],idA,NOW),null);
  assert.equal(findPublicInvitedActivity74([event()],idA,NaN),null);
  assert.equal(findPublicInvitedActivity74(null,idA,NOW),null);
});

test('v74 App loads fresh publicly discoverable activities and checks the ID',()=>{
  const start=app.indexOf('onOpenActivity74={invitation=>');
  const end=app.indexOf('onRead=',start);
  assert.ok(start>0&&end>start);
  const cb=app.slice(start,end);
  assert.ok(cb.includes("api<Activity[]>('/activities')"));
  assert.ok(cb.includes("filterDiscoverableActivities(rows,'','',now)"));
  assert.ok(cb.includes('findPublicInvitedActivity74(publicEvents,invitation.activityId,now)'));
  assert.ok(cb.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(cb.includes('if(!found)'));
  assert.ok(cb.includes('openActivityDetails(found,\'explore\')'));
  assert.ok(cb.includes("Alert.alert('Activity unavailable'"));
  assert.ok(!cb.includes("'POST'"));
  assert.ok(!cb.includes('/join'));
  assert.ok(!cb.includes('/members'));
});

test('v74 private messages have exact-ID action with legacy title fallback',()=>{
  assert.ok(chat.includes('onOpenActivity74?:(invitation:ActivityInvitation72)=>void'));
  assert.ok(chat.includes('if(invitation72.activityId&&onOpenActivity74)onOpenActivity74(invitation72)'));
  assert.ok(chat.includes('else onFindActivity72(invitation72.title)'));
  assert.ok(chat.includes('View invited activity ›'));
  assert.ok(chat.includes('⌕ Find in Explore ›'));
  assert.ok(chat.includes('event.stopPropagation();'));
});

test('v74 never changes the stored DM text or sends a message by pressing View',()=>{
  // v132 parses verified message previews in the cached presentation helper.
  assert.ok(chrome132.includes('invitation:message.deleted_at?null:parseActivityInvitation72(message.content)'));
  assert.ok(chat.includes('const invitation72=rowChrome132?.invitation??null;'));
  assert.ok(chat.includes('Clipboard.setStringAsync(currentRow284.content'));
  assert.ok(chat.includes('const currentRow284=resolveDirectMenuAction284(message)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  assert.ok(!chat.includes('joinLeaveSelectedActivity(invitation72'));
  assert.ok(share.includes('if(isPublicActivityId74(activity.id))'));
  assert.ok(parser.includes('rows.length===9'));
});

test('v74 old title-only search navigation remains available',()=>{
  assert.ok(app.includes('onFindActivity72={title=>'));
  assert.ok(app.includes('setSearch(title);'));
  assert.ok(app.includes("setExploreMode('list')"));
});
