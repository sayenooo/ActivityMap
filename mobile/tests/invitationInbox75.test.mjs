import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isInvitationPreview75,INVITATION_PREVIEW_LABEL75} from '../invitationInbox75.ts';
import {buildActivityInvitation} from '../activityShare.ts';
import {buildUnifiedChats,filterUnifiedChats} from '../unifiedChats.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const panel=read('../UnifiedChatsPanel.tsx');
const direct=read('../DirectInboxPanel.tsx');
const helper=read('../invitationInbox75.ts');
const id='11111111-1111-4111-8111-111111111111';
const now=Date.parse('2026-11-18T08:00:00Z');
const invitation=buildActivityInvitation({
  id:'22222222-2222-4222-8222-222222222222',
  title:'Lacrosse practice',location_name:'Main field',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
  status:'ACTIVE',registration_open:true,
},now);
const dm=(preview=invitation,overrides={})=>({
  user_id:id,display_name:'Mina',last_message:preview,
  last_sent_at:'2026-11-18T09:00:00Z',unread_count:1,...overrides
});

test('v75 classifies full v74 invite but not ordinary private text',()=>{
  assert.equal(isInvitationPreview75(invitation),true);
  for(const value of ['Hello','Lacrosse practice','',null,[],{},
    '✨ ActivityMap invitation','✨ ActivityMap invitation\n']){
    assert.equal(isInvitationPreview75(value),false);
  }
});

test('v75 recognizes typical clipped server previews while treating them only as visual hints',()=>{
  assert.equal(isInvitationPreview75(invitation.slice(0,140)),true);
  assert.equal(isInvitationPreview75(invitation.replace(/\n/g,'\r\n')),true);
  assert.equal(isInvitationPreview75(invitation+'x'.repeat(2100)),false);
  assert.ok(helper.includes('do not trust this marker'));
  assert.ok(helper.includes('The chat screen independently validates'));
});

test('v75 rejects messages that merely include an invite marker somewhere in text',()=>{
  for(const message of [
    'hi\n'+invitation,
    '✨ ActivityMap invitation\nFake',
    '✨ ActivityMap invitation\n\n',
    '✨ ActivityMap invitation\n\n\u0000unsafe\n📅 20 Nov',
    '✨ ActivityMap invitation\n\n Test\n📅 20 Nov',
  ])assert.equal(isInvitationPreview75(message),false);
});

test('v75 Invitations folder exposes only latest private invitations',()=>{
  const rows=buildUnifiedChats([],[
    dm(),dm('ordinary chat',{user_id:'33333333-3333-4333-8333-333333333333'}),
  ],[]);
  assert.deepEqual(filterUnifiedChats(rows,'','invitations').map(x=>x.key),['private:'+id]);
  assert.equal(filterUnifiedChats(rows,'','all').length,2);
  assert.equal(filterUnifiedChats(rows,'','private').length,2);
});

test('v75 invitation folder respects existing archive isolation and accepts read previews',()=>{
  const rows=buildUnifiedChats([],[dm(invitation,{unread_count:0})],[]);
  assert.equal(filterUnifiedChats(rows,'','invitations').length,1);
  assert.equal(filterUnifiedChats(rows,'','unread').length,0);
  assert.equal(filterUnifiedChats(rows,'','invitations',['private:'+id]).length,0);
  assert.equal(filterUnifiedChats(rows,'','archived',['private:'+id]).length,1);
});

test('v75 does not change server-authoritative unread counts',()=>{
  const rows=buildUnifiedChats([],[dm(invitation,{unread_count:7})],[]);
  assert.equal(rows[0].unread,7);
  assert.equal(filterUnifiedChats(rows,'','invitations')[0].unread,7);
  assert.equal(filterUnifiedChats(rows,'','unread').length,1);
});

test('v75 filters remain local, bounded and never grant access from an invite',()=>{
  assert.ok(!helper.includes('api('));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!helper.includes('joinLeaveSelectedActivity'));
  assert.ok(helper.includes('value.length>2000'));
  const rows=buildUnifiedChats([],[dm()],[]);
  assert.equal(filterUnifiedChats(rows,'not-found','invitations').length,0);
});

test('v75 Chats shows a prominent invitation shortcut and sixth folder',()=>{
  assert.ok(panel.includes("{value:'invitations',label:'Invitations'}"));
  assert.ok(panel.includes("invitationCount75>0&&folder!=='invitations'"));
  assert.ok(panel.includes("setSearch('');setFolder('invitations');"));
  assert.ok(panel.includes('accessibilityLabel={`Review ${invitationCount75} activity invitation conversations`}'));
  assert.ok(panel.includes("item.value==='invitations'?"));
  assert.ok(panel.includes('onPress={()=>open(row)}'));
});

test('v75 both inboxes render a neutral preview without replacing message content',()=>{
  assert.ok(panel.includes('isInvitationPreview75(row.preview)'));
  assert.ok(panel.includes('INVITATION_PREVIEW_LABEL75'));
  assert.ok(direct.includes('isInvitationPreview75(row.last_message)'));
  assert.ok(direct.includes('INVITATION_PREVIEW_LABEL75'));
  assert.ok(INVITATION_PREVIEW_LABEL75.includes('Open chat to review'));
  assert.ok(!INVITATION_PREVIEW_LABEL75.includes('unread'));
});

test('v75 muted and archived chats keep existing rules and no push notifications are claimed',()=>{
  assert.ok(panel.includes('mutedSet.has(row.key)'));
  assert.ok(panel.includes('archivedSet.has(row.key)'));
  assert.ok(panel.includes('Long-press a chat to pin, mute or archive.'));
  assert.ok(panel.includes('Mute in-app alerts'));
 assert.ok(!panel.includes('expo-notifications'));
 assert.ok(!panel.includes('requestPermissionsAsync'));
  assert.ok(!helper.includes('expo-notifications'));
});
