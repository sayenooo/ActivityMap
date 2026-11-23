import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {highlightSegments,findMessageMatches} from '../messageSearch.ts';
import {parseActivityInvitation72} from '../activityInvitation72.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const dm=read('../DirectChatPanel.tsx');
const chrome=read('../directMessageChrome132.ts');
const poll=read('../directPoll133.ts');
const bodyStart=dm.indexOf('const DirectMessageBody148=React.memo(');
const timeStart=dm.indexOf('const DirectMessageTime148=React.memo(');
const viewStart=dm.indexOf('export default function DirectChatPanel(');
const body=dm.slice(bodyStart,dm.indexOf('/** Read receipts and edits change independently',bodyStart));
const time=dm.slice(timeStart,viewStart);
const rendering=dm.slice(dm.indexOf('const renderDirectMessage161=React.useCallback('),
  dm.indexOf('ListFooterComponent={<'));

test('v148 body is memoized at module scope rather than recreated on every render',()=>{
 assert.ok(bodyStart>=0&&timeStart>bodyStart&&viewStart>timeStart);
 assert.ok(body.includes('React.memo(function DirectMessageBody148('));
});
test('v148 read receipt is separately memoized at module scope',()=>{
 assert.ok(time.includes('React.memo(function DirectMessageTime148('));
});
test('v148 memo uses the default React shallow equality (no custom callback)',()=>{
 assert.ok(body.trimEnd().endsWith('});'));
 assert.ok(time.trimEnd().endsWith('});'));
 assert.ok(!body.includes('areEqual('));
 assert.ok(!time.includes('areEqual('));
});
test('v148 body props contain scalar content, search and invitation values only',()=>{
 const start=dm.indexOf('type DirectMessageBody148Props=');
 const props=dm.slice(start,bodyStart);
 for(const field of ['content:string','mine:boolean','searchOpen:boolean','searchText:string',
   'invitationTitle:string|null','invitationWhen:string|null','invitationLocation:string|null'])
   assert.ok(props.includes(field),field);
 for(const banned of ['ReactNode','message:DirectMessage','onPress','object','callback'])
   assert.ok(!props.includes(banned),banned);
});
test('v148 timestamp props contain primitive read/edit/delete flags only',()=>{
 const props=dm.slice(dm.indexOf('type DirectMessageTime148Props='),timeStart);
 for(const field of ['mine:boolean','timeLabel:string','read:boolean','edited:boolean','deleted:boolean'])
   assert.ok(props.includes(field),field);
});
test('v148 actual chat passes original message body text and sender ownership',()=>{
 assert.ok(rendering.includes('content={message.content} mine={mine}'));
 assert.ok(rendering.includes('<DirectMessageBody148'));
});
test('v148 closed search passes a stable empty query to the body',()=>{
 assert.ok(rendering.includes("searchOpen={searchOpen} searchText={searchOpen?searchText:''}"));
});
test('v148 search always highlights visible text using the original content',()=>{
 assert.ok(body.includes('searchOpen&&searchText.trim()'));
 assert.ok(body.includes('highlightSegments(content,searchText)'));
 assert.ok(body.includes(':content}'));
});
test('v148 highlight component preserves matching and nonmatching characters',()=>{
 const value='İstanbul Сәлем 서울 Hello';
 const segments=highlightSegments(value,'hello');
 assert.equal(segments.map(s=>s.text).join(''),value);
 assert.deepEqual(segments.filter(s=>s.match).map(s=>s.text),['Hello']);
});
test('v148 search remains local to already verified messages',()=>{
 const messages=[{id:'a',content:'hello'},{id:'b',content:'world'}];
 assert.deepEqual(findMessageMatches(messages,'HELLO').map(row=>row.id),['a']);
 assert.ok(dm.includes('findMessageMatches(messages,searchText)'));
});
test('v148 invitation preview uses verified chrome and not arbitrary text',()=>{
 assert.ok(chrome.includes('invitation:message.deleted_at?null:parseActivityInvitation72(message.content)'));
 assert.ok(rendering.includes('const invitation72=rowChrome132?.invitation??null;'));
});
test('v148 invitation preview passes only scalar title, schedule and location',()=>{
 assert.ok(rendering.includes('invitationTitle={invitation72?.title??null}'));
 assert.ok(rendering.includes('invitationWhen={invitation72?.when??null}'));
 assert.ok(rendering.includes('invitationLocation={invitation72?.location??null}'));
});
test('v148 an ordinary or spoofed message cannot become an invitation',()=>{
 for(const value of ['Hello!', '✨ ActivityMap invitation',null,''])
  assert.equal(parseActivityInvitation72(value),null);
 assert.ok(body.includes('return invitationTitle!==null&&!searchOpen'));
});
test('v148 inviting activity is still preview-only and never joins automatically',()=>{
 assert.ok(body.includes('Preview only · Check current availability in Explore'));
 assert.ok(rendering.includes('onFindActivity72(invitation72.title)'));
 assert.ok(rendering.includes('onOpenActivity74(invitation72)'));
});
test('v148 invitation card retains visible date, location and heading',()=>{
 for(const part of ['✦ ACTIVITY INVITATION','{invitationTitle}','📅 {invitationWhen}',
   '📍 {invitationLocation}','styles.invitationCard73'])
  assert.ok(body.includes(part),part);
});
test('v148 raw invite content remains selectable during message search',()=>{
 assert.ok(body.includes('invitationTitle!==null&&!searchOpen'));
 assert.ok(body.includes('highlightSegments(content,searchText)'));
});
test('v148 read receipt reflects only the server-confirmed read timestamp',()=>{
 assert.ok(rendering.includes('read={confirmedDirectRead194(message.read_at)}'));
 assert.ok(time.includes("mine&&read?' · ✓✓ Read':''"));
 assert.ok(time.includes("mine&&!read?' · ✓ Sent':''"));
});
test('v148 edits and deletes have independent presentation flags',()=>{
 assert.ok(rendering.includes('edited={!!message.edited_at}'));
 assert.ok(rendering.includes('deleted={!!message.deleted_at}'));
 assert.ok(time.includes("edited&&!deleted?' · edited':''"));
 assert.ok(time.includes("deleted?' · deleted':''"));
});
test('v148 each timestamp follows the verified existing v132 chrome',()=>{
 assert.ok(rendering.includes("timeLabel={rowChrome132?.timeLabel??''}"));
 assert.ok(dm.includes('const messageChrome132=useMemo(()=>{'));
 assert.ok(dm.includes('sameDirectChromeKeys154(previous.keys,chromeKeys154)'));
});
test('v148 Reply links stay outside memoized text with authentication checks',()=>{
 assert.ok(rendering.includes('disabled={!replyPlan127}'));
 assert.ok(rendering.includes('action.jumpReply(message.id)'));
 assert.ok(!body.includes('replyToId'));
});
test('v148 reactions stay interactive and separate from pure memoized body',()=>{
 // v150 moved reactions to a sibling memoized component, not into body text.
 assert.ok(rendering.includes('<DirectReactionBadges150'));
 assert.ok(dm.includes('message.reactions.map(reaction=>'));
 assert.ok(dm.includes('reactToDirectMessage(message,reaction.emoji)'));
 assert.ok(!body.includes('reactToDirectMessage('));
});
test('v148 edit, long press and search highlight selection stay on the parent bubble',()=>{
 for(const value of ['onPress={()=>{','onLongPress={event=>{',
   'currentMatch?.id===message.id&&styles.activeMatch',
   'focusedInvitationId77===message.id&&styles.activeInvitation77'])
  assert.ok(rendering.includes(value),value);
});
test('v148 sending and optimistic messages keep the original API logic',()=>{
 assert.ok(dm.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(dm.includes('visibleDirectMessages131(messages,scopedPending275)'));
 assert.ok(dm.includes('onPress={()=>void send()}'));
 assert.ok(poll.includes('return old&&sameDirectRow133(old,row)?old:row;'));
});
test('v148 memo bodies have no network, storage, timers or mutation side effects',()=>{
 for(const source of [body,time]){
  for(const forbidden of ['api(', 'fetch(', 'SecureStore','AsyncStorage','setTimeout(', 'setInterval(',
   'setMessages(', 'onRead(', 'onSend('])
   assert.ok(!source.includes(forbidden),forbidden);
 }
});
test('v148 modified direct-chat screen parses cleanly as TypeScript JSX',()=>{
 const file=ts.createSourceFile('DirectChatPanel.tsx',dm,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
