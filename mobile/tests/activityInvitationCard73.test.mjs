import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseActivityInvitation72} from '../activityInvitation72.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const chat=read('../DirectChatPanel.tsx');
const chrome132=read('../directMessageChrome132.ts');
const app=read('../App.tsx');

const fixture={
  title:'Evening lacrosse',
  location_name:'Campus north field',
  start_at:'2026-11-24T10:00:00Z',
  end_at:'2026-11-24T12:00:00Z',
  status:'ACTIVE',
  registration_open:true,
};
const now=Date.parse('2026-11-18T08:00:00Z');

test('v73 real public invitation supplies safe title, time and place for a card',()=>{
  const text=buildActivityInvitation(fixture,now);
  const preview=parseActivityInvitation72(text);
  assert.equal(preview?.title,fixture.title);
  assert.equal(preview?.location,fixture.location_name);
  assert.ok(preview?.when.length>5);
});

test('v73 only a verified nondeleted message may render an invitation card',()=>{
  assert.ok(chrome132.includes('invitation:message.deleted_at?null:parseActivityInvitation72(message.content)'));
  assert.ok(chat.includes('const invitation72=rowChrome132?.invitation??null;'));
  assert.ok(chat.includes('invitationTitle={invitation72?.title??null}'));
  assert.ok(chat.includes('invitationWhen={invitation72?.when??null}'));
  assert.ok(chat.includes('invitationLocation={invitation72?.location??null}'));
  assert.ok(chat.includes('return invitationTitle!==null&&!searchOpen'));
  assert.ok(chat.includes('<View style={styles.invitationCard73}'));
});

test('v73 card has one heading, date and place without duplicating the raw invitation',()=>{
  const card=chat.slice(chat.indexOf('return invitationTitle!==null&&!searchOpen'),
    chat.indexOf(': <Text style={mine?styles.myText:styles.theirText}>'));
  assert.ok(card.includes('✦ ACTIVITY INVITATION'));
  assert.ok(card.includes('styles.invitationTitle73'));
  assert.ok(card.includes('📅 {invitationWhen}'));
  assert.ok(card.includes('📍 {invitationLocation}'));
  assert.equal((card.match(/invitationTitle}/g)||[]).length,2); // accessible summary + visible title
  assert.ok(!card.includes('message.content'));
});

test('v73 search preserves original message body and highlighting',()=>{
  assert.ok(chat.includes('return invitationTitle!==null&&!searchOpen'));
  assert.ok(chat.includes('searchOpen&&searchText.trim()'));
  assert.ok(chat.includes('highlightSegments(content,searchText)'));
  assert.ok(chat.includes(':content}'));
  assert.ok(chat.includes('content={message.content}'));
  assert.ok(chat.includes('findMessageMatches(messages,searchText)'));
});

test('v73 availability remains unconfirmed; no fake booking or automatic joining',()=>{
  assert.ok(chat.includes('Preview only · Check current availability in Explore'));
  assert.ok(chat.includes('Check availability in Explore.'));
  assert.ok(chat.includes('onFindActivity72(invitation72.title);'));
  assert.ok(chat.includes('Searches current public activities; does not reserve or join'));
  assert.ok(!chat.includes('joinActivity(invitation72'));
});

test('v73 compact card remains readable on iPhone mini and for both bubble directions',()=>{
  // v113 refreshed the palette. Preserve the useful v73 compact-layout
  // guarantees instead of freezing old white, 12px radius and padding.
  const cardStyle=chat.match(/invitationCard73:\{([^}]+)\}/)?.[1];
  assert.ok(cardStyle,'Invitation card style is present');
  assert.match(cardStyle,/backgroundColor:(?:AM108\.surface|'#fff')/);
  assert.ok(Number(cardStyle.match(/borderRadius:(\d+)/)?.[1])>=12,
    'Rounded invite card remains readable on small screens');
  assert.ok(Number(cardStyle.match(/padding:(\d+)/)?.[1])>=12,
    'Invite card preserves minimum readable spacing');
  assert.ok(Number(cardStyle.match(/minWidth:(\d+)/)?.[1])<=200,
    'Invite card must fit narrow message bubbles');
  assert.ok(chat.includes('minWidth:175'));
  assert.ok(chat.includes('invitationTitle73:{color:'));
  assert.ok(chat.includes('invitationDisclaimer73:{fontSize:10'));
  assert.ok(chat.includes('const mine=message.sender_id===userId;'));
  assert.ok(chat.includes('invitationSearch72,mine&&styles.invitationSearchMine72'));
  assert.ok(chat.includes('invitationSearch72:{minHeight:44'));
});

test('v73 retains long press actions and never modifies the actual stored message',()=>{
  assert.ok(chat.includes('onLongPress={event=>{'));
  assert.ok(chat.includes('setSelectedMessage(message);'));
  assert.ok(chat.includes('Clipboard.setStringAsync(currentRow284.content'));
  assert.ok(chat.includes('onForwardText(currentRow284.content)'));
  assert.ok(chat.includes('const currentRow284=resolveDirectMenuAction284(message)'));
  assert.ok(chat.includes('return currentDirectMenuAction284('));
  assert.ok(chat.includes('onPress={()=>void send()}'));
  assert.ok(app.includes('onFindActivity72={title=>'));
});

test('v73 ordinary text and malformed invite use the original text display',()=>{
  for(const value of ['hello world','✨ ActivityMap invitation','',null,
    '✨ ActivityMap invitation\nSpoofed booking']){
    assert.equal(parseActivityInvitation72(value),null);
  }
  assert.ok(chat.includes('style={mine?styles.myText:styles.theirText}'));
});

test('v73 pre-send invitation uses the same card without replacing the private draft',()=>{
  assert.ok(chat.includes('const previewInvite73=invitationDraft70?parseActivityInvitation72(invitationDraft70):null;'));
  assert.ok(chat.includes('previewInvite73.title'));
  assert.ok(chat.includes('previewInvite73.when'));
  assert.ok(chat.includes('previewInvite73.location'));
  assert.ok(chat.includes(': <Text style={styles.invitePreview70} numberOfLines={5}>{invitationDraft70}</Text>'));
  assert.ok(chat.includes('disabled={!draftReady70||!!draft.trim()||sending||invitationDraft70.length>2000}'));
  assert.ok(chat.includes('if(!draftReady70||draft.trim()||sending||invitationDraft70.length>2000)return;'));
  assert.ok(chat.includes('changePrivateDraft130(invitationDraft70);'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});
