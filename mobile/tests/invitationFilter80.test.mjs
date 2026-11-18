import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {filterChatInvitations80} from '../invitationFilter80.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {invitationPage79} from '../invitationList79.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const helper=read('../invitationFilter80.ts');
const me='11111111-1111-4111-8111-111111111111';
const friend='22222222-2222-4222-8222-222222222222';
const now=Date.parse('2026-11-18T10:00:00Z');
const message=(num,title='Campus Hiking',sender=friend,options={})=>{
  const id=String(num).padStart(8,'0')+'-0000-4000-8000-000000000001';
  return {
    id,sender_id:sender,
    content:buildActivityInvitation({
      title,location_name:'Sejong Campus',
      start_at:'2026-11-21T09:00:00Z',end_at:'2026-11-21T11:00:00Z',
      status:'ACTIVE',registration_open:true,
    },now),
    sent_at:new Date(now+num*60000).toISOString(),
    read_at:null,deleted_at:null,...options,
  };
};
const rows=[
  message(1,'Lacrosse practice',friend),
  message(2,'Café meetup',me),
  message(3,'Sejong Study Group',friend),
  message(4,'Night lacrosse',me),
  message(5,'Hiking meetup',friend),
];
const cards=listChatInvitations78(rows);
const filter=(q='',direction='all',actualRows=rows,actualCards=cards)=>
  filterChatInvitations80(actualCards,actualRows,me,q,direction);

test('v80 blank query and All preserve the validated chronological invitation list',()=>{
  assert.deepEqual(filter().map(row=>row.id),cards.map(row=>row.id));
  assert.deepEqual(filter('   ').map(row=>row.id),cards.map(row=>row.id));
});

test('v80 title search is case- and accent-insensitive',()=>{
  assert.deepEqual(filter('LACROSSE').map(row=>row.title),
    ['Lacrosse practice','Night lacrosse']);
  assert.deepEqual(filter('cafe').map(row=>row.title),['Café meetup']);
  assert.deepEqual(filter('CAFÉ!').map(row=>row.title),['Café meetup']);
});

test('v80 multiword search ignores word order and punctuation without searching message body',()=>{
  assert.deepEqual(filter('group SEJONG').map(row=>row.title),['Sejong Study Group']);
  assert.deepEqual(filter('Sejong-group').map(row=>row.title),['Sejong Study Group']);
  assert.deepEqual(filter('Sejong Campus'),[]);
  assert.deepEqual(filter('zzzz'),[]);
});

test('v80 Received and Sent derive only from verified message sender IDs',()=>{
  assert.deepEqual(filter('', 'received').map(row=>row.title),
    ['Lacrosse practice','Sejong Study Group','Hiking meetup']);
  assert.deepEqual(filter('', 'sent').map(row=>row.title),
    ['Café meetup','Night lacrosse']);
  assert.equal(filter('', 'sent').length+filter('', 'received').length,cards.length);
});

test('v80 search and sender directions compose correctly',()=>{
  assert.deepEqual(filter('lacrosse','sent').map(row=>row.title),['Night lacrosse']);
  assert.deepEqual(filter('lacrosse','received').map(row=>row.title),['Lacrosse practice']);
  assert.deepEqual(filter('cafe','received'),[]);
});

test('v80 read status never changes sender direction or fabricates new invitations',()=>{
  const readRows=rows.map(x=>({...x,read_at:'2026-11-18T12:00:00Z'}));
  assert.deepEqual(filter('', 'received',readRows).map(x=>x.id),
    filter('', 'received').map(x=>x.id));
  assert.ok(!helper.includes('unread_count'));
  assert.ok(!helper.includes('read_at'));
});

test('v80 duplicate titles remain distinct by validated message ID',()=>{
  const same=[message(1,'Study group',friend),message(2,'Study group',me)];
  const result=filterChatInvitations80(listChatInvitations78(same),same,me,'study','all');
  assert.equal(result.length,2);
  assert.notEqual(result[0].id,result[1].id);
});

test('v80 ignores missing, invalid or deleted message sender records',()=>{
  assert.deepEqual(filter('', 'all',rows.slice(1)).map(x=>x.title),
    cards.slice(1).map(x=>x.title));
  const deleted=rows.map((x,i)=>i===0?{...x,deleted_at:'2026-11-18T13:00:00Z'}:x);
  assert.equal(filter('', 'received',deleted).some(x=>x.title==='Lacrosse practice'),false);
  const invalid=rows.map((x,i)=>i===0?{...x,sender_id:'not-a-uuid'}:x);
  assert.equal(filter('', 'all',invalid).some(x=>x.title==='Lacrosse practice'),false);
});

test('v80 fails closed for unsupported filters, unknown accounts or unsafe input',()=>{
  for(const direction of ['unknown',null,'READ','',1]){
    assert.deepEqual(filter('',direction),[]);
  }
  for(const id of ['',null,'not-a-uuid',123]){
    assert.deepEqual(filterChatInvitations80(cards,rows,id,'','all'),[]);
  }
  for(const query of [null,12,{},'x'.repeat(81)]){
    assert.deepEqual(filterChatInvitations80(cards,rows,me,query,'all'),[]);
  }
});

test('v80 protects the existing 100 loaded-message boundary',()=>{
  assert.deepEqual(filterChatInvitations80(cards,new Array(101).fill(rows[0]),me,'','all'),[]);
  assert.deepEqual(filterChatInvitations80(new Array(101).fill(cards[0]),rows,me,'','all'),[]);
  assert.deepEqual(filterChatInvitations80({},rows,me,'','all'),[]);
  assert.deepEqual(filterChatInvitations80(cards,{},me,'','all'),[]);
});

test('v80 never mutates invitation cards or message history',()=>{
  const originalCards=JSON.stringify(cards);
  const originalRows=JSON.stringify(rows);
  filter('meetup','sent');
  filter('hiking','received');
  assert.equal(JSON.stringify(cards),originalCards);
  assert.equal(JSON.stringify(rows),originalRows);
});

test('v80 paginates filtered results, not the unfiltered chat list',()=>{
  const received=filter('','received');
  const first=invitationPage79(received,0);
  assert.equal(first.total,3);
  assert.equal(first.pages,1);
  const sent=filter('','sent');
  assert.equal(invitationPage79(sent,0).total,2);
  assert.equal(invitationPage79(filter('no matching event'),0).total,0);
});

test('v80 input and selected chips are visible only in the opt-in mini list',()=>{
  assert.ok(chat.includes('accessibilityLabel="Search activity invitations by title"'));
  assert.ok(chat.includes('maxLength={80} value={invitationSearch80}'));
  assert.ok(chat.includes("(['all','received','sent'] as const).map(mode=>"));
  assert.ok(chat.includes('accessibilityState={{selected:invitationDirection80===mode}}'));
  assert.ok(chat.includes('!searchOpen&&invitationCards78.length>1&&invitationListOpen79'));
  assert.ok(chat.includes('setInvitationDirection80(mode)'));
});

test('v80 filter changes reset paging and empty state offers explicit Clear filters',()=>{
  assert.ok(chat.includes('setInvitationSearch80(value.slice(0,80))'));
  assert.ok(chat.includes('setInvitationListPage79(0)'));
  assert.ok(chat.includes('invitationGroups83.rows.length===0'));
  assert.ok(chat.includes('No invitations match these filters.'));
  assert.ok(chat.includes('accessibilityLabel="Clear invitation filters"'));
  assert.ok(chat.includes("setInvitationSearch80('');"));
  assert.ok(chat.includes("setInvitationDirection80('all');"));
});

test('v80 resets private search on peer/account change and retains all older chat actions',()=>{
  assert.ok(chat.includes("setInvitationSearch80('');setInvitationDirection80('all');"));
  assert.ok(chat.includes('},[peerId,userId]);'));
  assert.ok(chat.includes('focusInvitation79(item)'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('highlightSegments(message.content,searchText)'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v80 no new network calls, private persisted content or authorization changes',()=>{
  for(const bad of ['api(', 'fetch(', 'AsyncStorage','SecureStore', 'setInterval(', '/join']){
    assert.ok(!helper.includes(bad),bad);
  }
  assert.ok(helper.includes('terms.every('));
  assert.ok(chat.includes('if(!invitationCards78.some(card=>card.id===next.id))return;'));
});

test('v80 DirectChatPanel still parses as TSX after v78 syntax regression',()=>{
  const source=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[]);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
