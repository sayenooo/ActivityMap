import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseActivityInvitation72} from '../activityInvitation72.ts';
import {buildActivityInvitation} from '../activityShare.ts';
import {displayEventTime} from '../timeUI.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const chrome132=read('../directMessageChrome132.ts');
const app=read('../App.tsx');
const helper=read('../activityInvitation72.ts');
const event={
  title:'Evening lacrosse practice',
  location_name:'Campus field',
  start_at:'2026-11-20T10:00:00Z',
  end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',
  registration_open:true,
};
const NOW=Date.parse('2026-11-18T09:00:00Z');
const invitation=buildActivityInvitation(event,NOW);

test('v72 recognizes the exact current ActivityMap invitation format',()=>{
  assert.deepEqual(parseActivityInvitation72(invitation),{
    title:event.title,
    when:displayEventTime(event.start_at),
    location:event.location_name,
  });
});

test('v72 recognizes both open and closed registration without promising a place',()=>{
  const closed=buildActivityInvitation({...event,registration_open:false},NOW);
  assert.equal(parseActivityInvitation72(closed)?.title,event.title);
  assert.ok(closed.includes('Registration is currently closed'));
  assert.ok(!helper.includes('/activities/{'));
});

test('v72 supports Unicode and quoted event titles safely',()=>{
  const title='Chess "rapid" & café ☕';
  const text=buildActivityInvitation({...event,title},NOW);
  assert.equal(parseActivityInvitation72(text)?.title,title);
});

test('v72 accepts copy/pasted CRLF while rejecting other unexpected content',()=>{
  assert.equal(parseActivityInvitation72(invitation.replace(/\n/g,'\r\n'))?.title,event.title);
  for(const payload of [null,undefined,[],{},42,'', '✨ ActivityMap invitation',
    'ActivityMap invitation '+event.title]){
    assert.equal(parseActivityInvitation72(payload),null);
  }
});

test('v72 rejects forged or modified invitation formats',()=>{
  const lines=invitation.split('\n');
  const corrupt=[
    [...lines.slice(0,7),'Open this private link to join.'].join('\n'),
    [...lines.slice(0,6),'Guaranteed spot!',lines[7]].join('\n'),
    [...lines.slice(0,3),'📅 ',...lines.slice(4)].join('\n'),
    [...lines.slice(0,4),'📍 ',...lines.slice(5)].join('\n'),
    [...lines.slice(0,2),'other title',...lines.slice(3)].join('\n'),
    invitation+'\nClick me',
    invitation.replace('✨ ActivityMap invitation','✨ ActivityMap booking'),
  ];
  for(const text of corrupt)assert.equal(parseActivityInvitation72(text),null);
});

test('v72 bounds untrusted invitation size and title and rejects controls',()=>{
  const lines=invitation.split('\n');
  for(const title of ['A'.repeat(121),'\u0000Bad',' Wrong']) {
    const edited=[...lines];edited[2]=title;
    edited[7]=`Open ActivityMap → Explore and search for "${title}".`;
    assert.equal(parseActivityInvitation72(edited.join('\n')),null);
  }
  assert.equal(parseActivityInvitation72(invitation+'z'.repeat(2001)),null);
});

test('v72 only shows a search CTA on nondeleted validated DM content',()=>{
  assert.ok(chrome132.includes('parseActivityInvitation72(message.content)'));
  assert.ok(chrome132.includes('invitation:message.deleted_at?null:parseActivityInvitation72(message.content)'));
  assert.ok(chat.includes('const invitation72=rowChrome132?.invitation??null;'));
  assert.ok(chat.includes('invitation72&&onFindActivity72&&<Pressable'));
  assert.ok(chat.includes('accessibilityLabel="Find invited activity in Explore"'));
  assert.ok(chat.includes('event.stopPropagation();'));
  assert.ok(chat.includes('onFindActivity72(invitation72.title);'));
  assert.ok(chat.includes('⌕ Find in Explore ›'));
  assert.ok(chat.includes('minHeight:44'));
});

test('v72 never treats chat message as authority to join or book',()=>{
  assert.ok(chat.includes('does not reserve or join'));
  assert.ok(helper.includes('NOT an event link, a booking or an ID'));
  for(const forbidden of ['fetch(', 'api(', 'SecureStore','expo-location','expo-calendar','setInterval(', 'http://','https://']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
});

test('v72 Find action returns to Explore list with exact bounded title',()=>{
  const callback=app.slice(app.indexOf('onFindActivity72={title=>'),app.indexOf('onRead=',app.indexOf('onFindActivity72={title=>')));
  assert.ok(callback.includes("typeof title!=='string'||!title.trim()||title.length>120"));
  for(const snippet of ["setInviteIntent70(null)","setDirectPeer(null)",
    "setSelected(null)","setScreen('explore')","setSearch(title)",
    "setExploreMode('list')","setFavoritesOnly(false)","setCategory('')",
    "setTimeFilter('all')","setRegistrationOpenOnly(false)","setVisibleLimit(20)"]){
    assert.ok(callback.includes(snippet),snippet);
  }
  assert.ok(!callback.includes('joinLeaveSelectedActivity'));
  assert.ok(!callback.includes("'POST'"));
});

test('v72 original v70 preview and protected manual Send remain intact',()=>{
  assert.ok(chat.includes('Activity invitation · preview only'));
  assert.ok(chat.includes('Existing private draft')||chat.includes('existing private draft'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  // v87 adds My Events as a third Back destination without changing manual Send.
  const back=app.slice(app.indexOf('onBack={() => {',app.indexOf('<DirectChatPanel')),
    app.indexOf('onFindActivity72=',app.indexOf('<DirectChatPanel')));
  assert.ok(back.includes("setScreen(returnToMyEvents?'joined':returnToDetails?'explore':profileBack);"));
  assert.ok(back.includes("inviteIntent70?.origin==='my-events'"));
  assert.ok(back.includes("inviteIntent70?.activityId===selected?.id"));
});
