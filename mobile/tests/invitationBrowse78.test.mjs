import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {listChatInvitations78,navigateChatInvitation78} from '../invitationBrowse78.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationBrowse78.ts');
const idA='11111111-1111-4111-8111-111111111111';
const idB='22222222-2222-4222-8222-222222222222';
const idC='33333333-3333-4333-8333-333333333333';
const friend='99999999-9999-4999-8999-999999999999';
const self='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const now=Date.parse('2026-11-18T10:00:00Z');
const event=(title='Field game',id)=>({
  ...(id?{id}:{}),
  title,location_name:'Campus field',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',registration_open:true,
});
const invite=(title='Field game',id)=>buildActivityInvitation(event(title,id),now);
const msg=(id=idA,changes={})=>({
  id,sender_id:friend,content:invite(),
  sent_at:'2026-11-18T10:10:00Z',read_at:null,deleted_at:null,...changes,
});

test('v78 sorts verified invitation messages by sent_at, not API order',()=>{
  const rows=[
    msg(idC,{content:invite('Yoga'),sent_at:'2026-11-18T12:00:00Z'}),
    msg(idA,{content:invite('Hiking'),sent_at:'2026-11-18T10:00:00Z'}),
    msg(idB,{content:invite('Coffee'),sent_at:'2026-11-18T11:00:00Z'}),
  ];
  assert.deepEqual(listChatInvitations78(rows).map(x=>x.title),['Hiking','Coffee','Yoga']);
  assert.deepEqual(listChatInvitations78(rows).map(x=>x.id),[idA,idB,idC]);
});

test('v78 includes sent and read invitations without inventing unread counts',()=>{
  const rows=[
    msg(idA,{sender_id:self,read_at:'2026-11-18T11:00:00Z'}),
    msg(idB,{read_at:'2026-11-18T11:30:00Z'}),
  ];
  assert.equal(listChatInvitations78(rows).length,2);
  assert.ok(!helper.includes('unread_invitation_count'));
});

test('v78 supports legacy text-only and identified v74 event cards',()=>{
  const a=invite('Chess');
  const b=invite('Chess',idC);
  const cards=listChatInvitations78([msg(idA,{content:a}),msg(idB,{content:b})]);
  assert.equal(cards[0].activityId,undefined);
  assert.equal(cards[1].activityId,idC);
  assert.equal(cards[0].title,'Chess');
});

test('v78 rejects deleted messages, malformed invite, invalid message ID and date',()=>{
  const rows=[
    msg(idA,{deleted_at:'2026-11-18T12:30:00Z'}),
    msg(idB,{content:'ordinary message'}),
    msg(idC,{sent_at:'not a date'}),
    msg('not-a-uuid'),
    msg(idC,{content:invite('Valid'),sent_at:'2026-11-18T12:40:00Z'}),
  ];
  assert.deepEqual(listChatInvitations78(rows).map(x=>x.id),[idC]);
});

test('v78 fails safely with bad or excessive thread payloads',()=>{
  for(const value of [null,{},'',undefined,4,[],new Array(101).fill(msg())]){
    assert.deepEqual(listChatInvitations78(value),[]);
  }
});

test('v78 duplicate IDs do not create duplicate controls',()=>{
  const rows=[msg(idA),msg(idA,{content:invite('Updated')})];
  const cards=listChatInvitations78(rows);
  assert.equal(cards.length,1);
  assert.equal(cards[0].title,'Updated');
});

test('v78 equal timestamps have deterministic UUID ordering',()=>{
  assert.deepEqual(listChatInvitations78([msg(idC),msg(idA),msg(idB)]).map(x=>x.id),
    [idA,idB,idC]);
});

test('v78 next and previous start at either end when there is no selection',()=>{
  const rows=listChatInvitations78([msg(idB),msg(idA),msg(idC)]);
  assert.equal(navigateChatInvitation78(rows,null,1)?.id,idA);
  assert.equal(navigateChatInvitation78(rows,null,-1)?.id,idC);
  assert.equal(navigateChatInvitation78(rows,'unknown',1)?.id,idA);
});

test('v78 next and previous wrap around all loaded cards',()=>{
  const rows=listChatInvitations78([msg(idA),msg(idB),msg(idC)]);
  assert.equal(navigateChatInvitation78(rows,idA,-1)?.id,idC);
  assert.equal(navigateChatInvitation78(rows,idC,1)?.id,idA);
  assert.equal(navigateChatInvitation78(rows,idA,1)?.id,idB);
  assert.equal(navigateChatInvitation78(rows,idC,-1)?.id,idB);
  assert.equal(navigateChatInvitation78([],null,1),null);
  assert.equal(navigateChatInvitation78(rows,idA,0),null);
});

test('v78 toolbar displays an accurate position only after the user selects a card',()=>{
  assert.ok(chat.includes('const invitationCards78=useMemo(()=>listChatInvitations78(messages),[messages]);'));
  assert.ok(chat.includes('const activeInvitationIndex78=invitationCards78.findIndex(row=>row.id===focusedInvitationId77)'));
  assert.ok(chat.includes("activeInvitationIndex78>=0?activeInvitationIndex78+1:'–'"));
  assert.ok(chat.includes("invitationCards78[activeInvitationIndex78].title"));
  assert.ok(chat.includes("!searchOpen&&invitationCards78.length>1"));
});

test('v78 previous and next use measured bubble offset, not an API or automatic join',()=>{
  assert.ok(chat.includes('accessibilityLabel="Previous activity invitation"'));
  assert.ok(chat.includes('accessibilityLabel="Next activity invitation"'));
  assert.ok(chat.includes('onPress={()=>navigateInvitation78(-1)}'));
  assert.ok(chat.includes('onPress={()=>navigateInvitation78(1)}'));
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('setFocusedInvitationId77(next.id)'));
  assert.ok(chat.includes('pendingInvitationJump77.current=next.id'));
  assert.ok(chat.includes('bubbleOffset.current[next.id]'));
  assert.ok(chat.includes('followLatest.current=false;setAtBottom(false)'));
  const fn=chat.slice(chat.indexOf('function navigateInvitation78(direction:-1|1){'),
    chat.indexOf('const inviteTarget77='));
  assert.ok(!fn.includes('/join'));
  assert.ok(!fn.includes("'POST'"));
});

test('v78 works with small screens while preserving v77 and message search',()=>{
  assert.ok(chat.includes('inviteBrowseButton78:{minWidth:44,minHeight:44'));
  assert.ok(chat.includes('inviteBrowseLabel78:{flex:1,minWidth:0'));
  assert.ok(chat.includes('numberOfLines={1} style={styles.inviteBrowseTitle78}'));
  assert.ok(chat.includes('accessibilityLabel="Jump to recent unread activity invitation"'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('highlightSegments(message.content,searchText)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  assert.ok(chat.includes('focusedInvitationId77===message.id&&styles.activeInvitation77'));
});

test('v78 never persists message content or widens chat visibility',()=>{
  for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setInterval(', 'joinLeaveSelectedActivity']) {
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(chat.includes("useChatDraft(userId,'private',peer.user_id)"));
});
