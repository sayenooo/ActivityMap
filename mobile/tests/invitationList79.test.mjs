import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {invitationPage79,INVITATIONS_PER_PAGE79} from '../invitationList79.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationList79.ts');
const me='00000000-0000-4000-8000-000000000001';
const friend='00000000-0000-4000-8000-000000000002';
const now=Date.parse('2026-11-18T11:00:00Z');
const message=(n,options={})=>{
  const id=String(n).padStart(8,'0')+'-0000-4000-8000-000000000001';
  const event={
    title:'Event '+n,location_name:'Campus '+n,
    start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
    status:'ACTIVE',registration_open:true,
  };
  return {
    id,sender_id:n%2?me:friend,
    content:buildActivityInvitation(event,now),
    sent_at:new Date(now+n*60000).toISOString(),
    read_at:null,deleted_at:null,...options,
  };
};
const list=n=>listChatInvitations78(Array.from({length:n},(_,index)=>message(index+1)));

test('v79 shows four most recent valid cards per page',()=>{
  assert.equal(INVITATIONS_PER_PAGE79,4);
  const items=list(9);
  assert.deepEqual(invitationPage79(items,0).rows.map(row=>row.title),
    ['Event 9','Event 8','Event 7','Event 6']);
  assert.deepEqual(invitationPage79(items,1).rows.map(row=>row.title),
    ['Event 5','Event 4','Event 3','Event 2']);
  assert.deepEqual(invitationPage79(items,2).rows.map(row=>row.title),
    ['Event 1']);
});

test('v79 page metadata and bounds are accurate for 0, 1, 4, 5 items',()=>{
  assert.deepEqual(invitationPage79([],0),{rows:[],page:0,pages:0,total:0});
  for(const count of [1,4,5,9]){
    const result=invitationPage79(list(count),0);
    assert.equal(result.total,count);
    assert.equal(result.pages,Math.ceil(count/4));
    assert.equal(result.rows.length,Math.min(4,count));
  }
});

test('v79 impossible page numbers clamp to existing pages',()=>{
  const rows=list(9);
  assert.equal(invitationPage79(rows,-100).page,0);
  assert.equal(invitationPage79(rows,999).page,2);
  assert.equal(invitationPage79(rows,2).rows[0].title,'Event 1');
});

test('v79 rejects nonarray and noninteger state rather than guessing',()=>{
  assert.deepEqual(invitationPage79(null,0),{rows:[],page:0,pages:0,total:0});
  assert.deepEqual(invitationPage79({},0),{rows:[],page:0,pages:0,total:0});
  for(const page of [NaN,Infinity,-Infinity,1.5,'1',null,undefined]){
    assert.deepEqual(invitationPage79(list(2),page),{rows:[],page:0,pages:0,total:0});
  }
});

test('v79 does not mutate the chronological v78 navigation order',()=>{
  const items=list(7),before=items.map(row=>row.id);
  invitationPage79(items,0);
  invitationPage79(items,1);
  assert.deepEqual(items.map(row=>row.id),before);
  assert.equal(items[0].title,'Event 1');
});

test('v79 deleted or malformed DMs cannot appear in mini list',()=>{
  const actual=listChatInvitations78([
    message(1,{deleted_at:'2026-11-18T12:00:00Z'}),
    message(2,{content:'Hello'}),
    message(3),
  ]);
  assert.equal(invitationPage79(actual,0).total,1);
  assert.equal(invitationPage79(actual,0).rows[0].title,'Event 3');
});

test('v79 reacts safely when fresh messages reduce available pages',()=>{
  assert.equal(invitationPage79(list(9),2).page,2);
  const shrink=invitationPage79(list(3),2);
  assert.equal(shrink.page,0);
  assert.equal(shrink.rows.length,3);
});

test('v79 mini list is opt-in and not shown during message search',()=>{
  assert.ok(chat.includes('const [invitationListOpen79,setInvitationListOpen79]=useState(false)'));
  assert.ok(chat.includes('!searchOpen&&invitationCards78.length>1&&invitationListOpen79'));
  assert.ok(chat.includes('accessibilityLabel="Show invitation list"'));
  assert.ok(chat.includes('accessibilityState={{expanded:invitationListOpen79}}'));
  assert.ok(chat.includes('setInvitationListOpen79(open=>!open)'));
});

test('v79 each card has its own title, actual send timestamp, direction and tap action',()=>{
  assert.ok(chat.includes('invitationListSlice79.rows.map(item=>'));
  assert.ok(chat.includes('accessibilityLabel={`Jump to invitation: ${item.title}`}'));
  assert.ok(chat.includes('messageById.get(item.id)?.sender_id===userId'));
  assert.ok(chat.includes("mine?'You sent':'Received'"));
  assert.ok(chat.includes('displayEventTime(item.sentAt)'));
  assert.ok(chat.includes('focusInvitation79(item)'));
  assert.ok(chat.includes('setInvitationListOpen79(false)'));
  assert.ok(chat.includes('selected&&styles.invitationListSelected79'));
});

test('v79 can only focus one of this thread authenticated valid invitation cards',()=>{
  assert.ok(chat.includes('if(!invitationCards78.some(card=>card.id===next.id))return;'));
  assert.ok(chat.includes('setFocusedInvitationId77(next.id)'));
  assert.ok(chat.includes('jumpToVerifiedDirect156(next.id,0.3);'));
  assert.ok(chat.includes('scroll.current?.scrollToIndex({index,animated:true,viewPosition});'));
  assert.ok(chat.includes('pendingVirtualJump156.current={'));
  const fn=chat.slice(chat.indexOf('function focusInvitation79('),chat.indexOf('const inviteTarget77='));
  assert.ok(!fn.includes("'POST'"));
  assert.ok(!fn.includes('/join'));
});

test('v79 older/newer page buttons have exact accessible and disabled states',()=>{
  assert.ok(chat.includes('accessibilityLabel="Newer invitation list page"'));
  assert.ok(chat.includes('accessibilityLabel="Older invitation list page"'));
  assert.ok(chat.includes('disabled={invitationListSlice79.page===0}'));
  assert.ok(chat.includes('disabled={invitationListSlice79.page>=invitationListSlice79.pages-1}'));
  assert.ok(chat.includes('invitationListSlice79.page+1} / {invitationListSlice79.pages'));
});

test('v79 layout is compact and per-account state resets',()=>{
  assert.ok(chat.includes('invitationListRow79:{minHeight:50'));
  assert.ok(chat.includes('inviteListToggle79:{minWidth:44,minHeight:44'));
  assert.ok(chat.includes('invitationListPageButton79:{minHeight:44'));
  assert.ok(chat.includes('numberOfLines={1} style={styles.invitationListRowTitle79}'));
  assert.ok(chat.includes('setInvitationListOpen79(false);setInvitationListPage79(0)'));
  const reset=chat.slice(chat.indexOf('setUnreadInvitationId77(null);setFocusedInvitationId77(null);'));
  assert.match(reset,/^([\s\S]*?)\},\[peerId,userId,token\]\);/);
  assert.ok(reset.slice(0,reset.indexOf('},[peerId,userId,token]);')).includes('setInvitationListOpen79(false);setInvitationListPage79(0)'));
});

test('v79 preserves v77/v78 navigation, v74 event open and original search',()=>{
  assert.ok(chat.includes('function navigateInvitation78(direction:-1|1){'));
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('onOpenActivity74(invitation72)'));
  assert.ok(chat.includes('highlightSegments(content,searchText)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v79 helper cannot fetch, persist, send, join or invent availability',()=>{
  for(const forbidden of ['api(', 'fetch(', 'AsyncStorage', 'SecureStore', 'setInterval(', '/join']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(helper.includes('items.slice().reverse().slice('));
});

test('v79 DirectChatPanel remains parseable TSX after prior missing brace regression',()=>{
  const source=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const messages=source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n'));
  assert.deepEqual(messages,[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
