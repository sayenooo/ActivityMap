import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findLatestUnreadInvitation77} from '../invitationJump77.ts';
import {buildActivityInvitation} from '../activityShare.ts';
import {parseActivityInvitation72} from '../activityInvitation72.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationJump77.ts');
const app=read('../App.tsx');
const me='00000000-0000-4000-8000-000000000001';
const friend='00000000-0000-4000-8000-000000000002';
const m1='11111111-1111-4111-8111-111111111111';
const m2='22222222-2222-4222-8222-222222222222';
const m3='33333333-3333-4333-8333-333333333333';
const now=Date.parse('2026-11-18T10:00:00Z');
const invitation=buildActivityInvitation({
  id:'44444444-4444-4444-8444-444444444444',
  title:'Evening lacrosse',location_name:'Campus field',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',registration_open:true,
},now);
const message=(id=m1,changes={})=>({
  id,sender_id:friend,content:invitation,
  sent_at:'2026-11-18T10:15:00Z',read_at:null,deleted_at:null,...changes
});

test('v77 selects the most recent unread incoming invitation by sent_at',()=>{
  const rows=[
    message(m2,{sent_at:'2026-11-18T10:16:00Z'}),
    message(m1,{sent_at:'2026-11-18T10:14:00Z'}),
    message(m3,{content:'ordinary chat',sent_at:'2026-11-18T10:17:00Z'}),
  ];
  assert.equal(findLatestUnreadInvitation77(rows,me),m2);
});

test('v77 never jumps to own outgoing invitations',()=>{
  assert.equal(findLatestUnreadInvitation77([message(m1,{sender_id:me})],me),null);
});

test('v77 rejects already read messages and deleted or edited-away invitations',()=>{
  for(const changes of [
    {read_at:'2026-11-18T10:20:00Z'},
    {deleted_at:'2026-11-18T10:19:00Z'},
    {content:'Message deleted',deleted_at:'2026-11-18T10:19:00Z'},
    {content:'This is not an invite'},
    {content:'✨ ActivityMap invitation\nSpoofed event'},
  ]){
    assert.equal(findLatestUnreadInvitation77([message(m1,changes)],me),null);
  }
});

test('v77 ignores corrupted IDs, timestamps and untrusted data',()=>{
  for(const row of [
    message('not-an-uuid'),
    message(m1,{sent_at:'invalid'}),
    message(m1,{sender_id:''}),
    message(m1,{content:''}),
    null,undefined,{id:'???'},
  ])assert.equal(findLatestUnreadInvitation77([row],me),null);
  for(const value of [null,undefined,{},'bad',[]]){
    assert.equal(findLatestUnreadInvitation77(value,me),null);
  }
  assert.equal(findLatestUnreadInvitation77([message()],''),null);
  assert.equal(findLatestUnreadInvitation77([message()],null),null);
});

test('v77 ties use stable UUID ordering regardless of API order',()=>{
  const a=message(m1),b=message(m2);
  assert.equal(findLatestUnreadInvitation77([a,b],me),m2);
  assert.equal(findLatestUnreadInvitation77([b,a],me),m2);
});

test('v77 only navigates among the latest 100 fetched DMs',()=>{
  assert.equal(findLatestUnreadInvitation77(Array.from({length:101},()=>message()),me),null);
  assert.equal(findLatestUnreadInvitation77([message(),...Array(99).fill(message(m2,{content:'hello'}))],me),m1);
});

test('v77 recognizes both legacy and v74 invitations without any new endpoint',()=>{
  const {id,...older}={
    id:'44444444-4444-4444-8444-444444444444',
    title:'Evening lacrosse',location_name:'Campus field',
    start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
    status:'ACTIVE',registration_open:true,
  };
  const oldInvite=buildActivityInvitation(older,now);
  assert.equal(parseActivityInvitation72(oldInvite)?.activityId,undefined);
  assert.equal(findLatestUnreadInvitation77([message(m1,{content:oldInvite})],me),m1);
  assert.equal(findLatestUnreadInvitation77([message(m1,{content:invitation})],me),m1);
  assert.ok(!helper.includes('api('));
  assert.ok(!helper.includes('fetch('));
});

test('v77 captures the unread candidate before existing read receipt POST',()=>{
  const start=chat.indexOf('const unreadInvite77=findLatestUnreadInvitation77(rows,userId);');
  const update=chat.indexOf('setUnreadInvitationId77(unreadInvite77);',start);
  const post=chat.indexOf("token,'POST');",start);
  assert.ok(start>0&&update>start&&post>update);
  assert.match(chat,/if\(instance\.current!==current\|\|latestDirectScope167\.current!==directScope156\|\|\s*!directHistory316\.current\.isCurrent\(historyTicket316\)\)return;/);
  assert.ok(chat.includes('onReadRef.current?.()'));
  assert.ok(!chat.includes('api<unknown>(\`/me/direct-messages/invitations'));
});

test('v77 keeps jump available after read receipt changes on subsequent poll',()=>{
  assert.ok(chat.includes('if(unreadInvite77)setUnreadInvitationId77(unreadInvite77);'));
  assert.ok(!chat.includes('else setUnreadInvitationId77(null)'));
  assert.ok(chat.includes('const inviteTarget77=unreadInvitationId77?messageById.get(unreadInvitationId77):undefined;'));
  assert.ok(chat.includes('!inviteTarget77.deleted_at'));
  assert.ok(chat.includes('parseActivityInvitation72(inviteTarget77.content)'));
});

test('v77 jump is user-triggered, accessible, non-joining and highlights message',()=>{
  assert.ok(chat.includes('accessibilityLabel="Jump to recent unread activity invitation"'));
  assert.ok(chat.includes('accessibilityHint="Scrolls to an invitation that was unread when loaded; does not join"'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('!searchOpen&&canJumpInvitation77'));
  assert.ok(chat.includes('followLatest.current=false;setAtBottom(false)'));
  assert.ok(chat.includes('setFocusedInvitationId77(unreadInvitationId77)'));
  assert.ok(chat.includes('focusedInvitationId77===message.id&&styles.activeInvitation77'));
  assert.ok(chat.includes("jumpInvitation77:{marginHorizontal:12,marginTop:7,marginBottom:3,"));
  const jump=chat.slice(chat.indexOf('function jumpToInvitation77(){'),chat.indexOf('function navigateSearch('));
  assert.ok(!jump.includes('POST'));
  assert.ok(!jump.includes('/join'));
});

test('v156 invitation jump uses a verified virtual index without forced scroll-to-bottom',()=>{
  assert.ok(chat.includes('jumpToVerifiedDirect156(unreadInvitationId77,0.3);'));
  assert.ok(chat.includes('pendingVirtualJump156.current={'));
  assert.ok(chat.includes('directVisibleIndex156(messages,messageId)'));
  assert.ok(chat.includes('scroll.current?.scrollToIndex({index,animated:true,viewPosition});'));
  assert.ok(chat.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd'));
});

test('v77 clears transient invitation state when switching peer or account',()=>{
  assert.ok(chat.includes('setUnreadInvitationId77(null);setFocusedInvitationId77(null);'));
  assert.ok(chat.includes('pendingVirtualJump156.current=null'));
  assert.ok(chat.includes('},[peerId,userId,token]);'));
  assert.ok(app.includes("key={userId + ':' + directPeer.user_id}"));
});

test('v77 keeps normal DM search, drafts, editing and manual send intact',()=>{
  assert.ok(chat.includes('findMessageMatches(messages,searchText)'));
  assert.ok(chat.includes('highlightSegments(content,searchText)'));
  assert.ok(chat.includes("useChatDraft(userId,'private',peer.user_id)"));
  // v251: even identical retyped text is protected by the draft edit epoch.
  assert.match(chat,/if\(directDraftMayClear251\(submittedDraft130,latestDraft130\.current,\s*submittedDraftEpoch251,draftEditEpoch251\.current\)\)\{/);
  assert.ok(chat.includes("setDraft('');"));
  assert.ok(chat.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
  assert.ok(chat.includes('accessibilityLabel="Edit own private message"'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  assert.ok(chat.includes('accessibilityLabel="Jump to latest private message"'));
});
