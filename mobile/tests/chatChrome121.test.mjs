import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatAvatarInitials121,chatDayLabel121,pinnedMessagePreview121} from '../chatChrome121.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const chrome132=read('../directMessageChrome132.ts');
const helper=read('../chatChrome121.ts');

test('v121 initials preserve user-chosen name without invented presence or personal profile lookup',()=>{
 assert.equal(chatAvatarInitials121('По секрету'),'ПС');
 assert.equal(chatAvatarInitials121('ActivityMap'),'AC');
 assert.equal(chatAvatarInitials121('Alice Bob'),'AB');
 assert.equal(chatAvatarInitials121(' @sejong '),'SE');
 assert.equal(chatAvatarInitials121('김 민수'),'김민');
});
test('v121 unsupported and empty names use neutral app monogram, never unknown user identity',()=>{
 for(const value of [null,undefined,'','   ','!!!',123,{},'😀']){
  assert.equal(chatAvatarInitials121(value),'AM');
 }
});
test('v121 avatar labels use existing group and peer names, no network or fabricated online status',()=>{
 assert.ok(group.includes('chatAvatarInitials121(title)'));
 assert.ok(direct.includes('chatAvatarInitials121(peer.display_name)'));
 assert.ok(group.includes('Group avatar'));
 assert.ok(direct.includes('Conversation avatar'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('isOnline'));
});
test('v121 pin preview flattens line breaks and clips long untrusted text',()=>{
 assert.equal(pinnedMessagePreview121({content:' First \n  second\tline  '}),'First second line');
 const long=pinnedMessagePreview121({content:'a'.repeat(160)});
 assert.equal(Array.from(long).length,100);
 assert.ok(long.endsWith('…'));
});
test('v121 pin preview does not reveal deleted, removed or unreviewed contents',()=>{
 assert.equal(pinnedMessagePreview121({content:'Secret',deleted_at:'2026-11-19T00:00:00Z'}),
  'Message unavailable');
 assert.equal(pinnedMessagePreview121({content:'Secret',media:{status:'removed',kind:'photo'}}),
  'Attachment removed');
 assert.equal(pinnedMessagePreview121({content:'Secret',media:{status:'pending',kind:'video'}}),
  'Attachment awaiting review');
});
test('v121 attachments appear as accurate semantic labels without printing a file URL',()=>{
 assert.equal(pinnedMessagePreview121({content:'https://signed.invalid/token',media:{kind:'video',status:'visible'}}),
 'Video attachment');
 assert.equal(pinnedMessagePreview121({content:'https://signed.invalid/token',media:{kind:'photo',status:'visible'}}),
 'Photo attachment');
});
test('v121 pinned empty content and unsupported message fail safely',()=>{
 for(const input of [null,undefined,{content:null},{content:'   '},{content:123}]){
  assert.ok(['Message','Message unavailable'].includes(pinnedMessagePreview121(input)));
 }
});
test('v121 local date labels show Today and Yesterday using real instants',()=>{
 const now=new Date(2026,10,19,12,0,0).getTime();
 const today=new Date(2026,10,19,9,30,0).toISOString();
 const yesterday=new Date(2026,10,18,23,10,0).toISOString();
 assert.equal(chatDayLabel121(today,now),'Today');
 assert.equal(chatDayLabel121(yesterday,now),'Yesterday');
});
test('v121 invalid timestamps never produce fake date separators',()=>{
 for(const value of [null,undefined,42,'','nonsense']){
  assert.equal(chatDayLabel121(value),'');
 }
 assert.equal(chatDayLabel121('2026-11-19T00:00:00Z',Number.NaN),'');
});
test('v121 distant dates are formatted as calendar dates, not online presence',()=>{
 const result=chatDayLabel121('2024-06-09T12:00:00Z',
   new Date(2026,10,19,12,0,0).getTime());
 assert.ok(result.includes('2024'));
 assert.ok(!/online|seen|read/i.test(result));
});
test('v121 pinned strip has separate tap target and 44pt Unpin sibling',()=>{
 const start=group.indexOf('{!membersOpen && pin122.visible && <View style={styles.pinnedBar}>');
 const end=group.indexOf('{!membersOpen && searchOpen && <View style={styles.searchPanel}>',start);
 assert.ok(start>=0&&end>start);
 const pinned=group.slice(start,end);
 assert.ok(pinned.includes('Pinned message'));
 assert.ok(pinned.includes('pin122.preview'));
 assert.ok(pinned.includes('accessibilityLabel="Jump to pinned message"'));
 assert.ok(pinned.includes('scrollToIndex({index,animated:true,viewPosition:0.35})'));
 assert.ok(pinned.indexOf('</Pressable>')<pinned.indexOf('accessibilityLabel="Unpin group message"'),
   'Unpin must not be a nested Pressable inside Jump');
 assert.ok(group.includes('pinnedUnpin121:{minWidth:44,minHeight:44'));
 assert.ok(pinned.includes('groupSettings?.can_manage'));
});
test('v121 group composer exposes one default attachment toggle and opt-in media tray',()=>{
 assert.ok(group.includes('const mediaToolsOpen121=scopedMediaValue211(photoScope124,mediaToolsState211,false);'));
 assert.ok(group.includes('accessibilityState={{expanded:mediaToolsOpen121}}'));
 assert.ok(group.includes("'Show chat attachments'"));
 assert.ok(group.includes("'Hide chat attachments'"));
 const start=group.indexOf('{!editingMessage && mediaToolsOpen121 && attachments122.available');
 const end=group.indexOf('<View style={styles.composer}>',start);
 assert.ok(start>=0&&end>start);
 const tray=group.slice(start,end);
 for(const item of ['Choose stickers','Share GIF','Attach photo or video',
  'Photo / video','Stickers','Close attachment menu'])assert.ok(tray.includes(item),item);
 assert.ok(!group.includes('setMediaToolsOpen121(true);void sendSelectedReply()'));
});
test('v121 composer keeps guarded send, authenticated uploads and multiline keyboard',()=>{
 for(const feature of ['disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}','onPress={sendSelectedReply}',
    'submitBehavior="newline"','onPress={()=>void chooseGroupUpload()}',
    'mediaPanel === \'gif\'','mediaPanel === \'stickers\'']){
  assert.ok(group.includes(feature),feature);
 }
 assert.ok(group.includes('!membersOpen && (writable'));
 assert.ok(group.includes('keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'));
});
test('v121 direct chat groups verified loaded messages by calendar date',()=>{
 assert.ok(direct.includes('renderItem={renderDirectMessage161}'));
 assert.ok(chrome132.includes('chatDayLabel121(message.sent_at,now)'));
 assert.ok(chrome132.includes('previousDayLabel=dayLabel'));
 assert.ok(direct.includes('day121!==previousDay121'));
 assert.ok(direct.includes('style={styles.dayChip121}'));
 assert.ok(direct.includes('message.sender_id===userId'));
 assert.ok(direct.includes('message.read_at'));
});
test('v178 both message screens keep v121 avatar affordances within new night surfaces',()=>{
 for(const source of [group,direct]){
  assert.ok(source.includes("root:{flex:1,backgroundColor:'#121315'}"));
  assert.ok(source.includes(source===group?"list:{flex:1,backgroundColor:'#101116'}":"list:{flex:1,backgroundColor:'#101114'}"));
  assert.ok(source.includes('chatAvatar121:'));
  assert.ok(source.includes('chatAvatarText121:'));
 }
 assert.ok(group.includes('listContent:{paddingHorizontal:13,paddingVertical:16'));
 assert.ok(group.includes('contentContainerStyle={styles.listContent}'));
 assert.ok(direct.includes('contentContainerStyle={styles.listContent}'));
 assert.ok(direct.includes('listContent:{paddingHorizontal:12'));
});
test('v121 direct chat still uses existing member-only APIs and never guesses statuses',()=>{
 assert.ok(direct.includes('privateChatSubtitle85(messages.length,loading)'));
 assert.match(direct,/disabled=\{!draftReady70\|\|draftLoadError70\|\|!draft\.trim\(\)\|\|sending\|\|\s*draft\.trim\(\)\.length>CHAT_TEXT_LIMIT130\|\|replyUnavailable165\}/);
  assert.ok(direct.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
  assert.ok(direct.includes('const replyUnavailable165=!!replyTo&&!replyPreviewTarget163;'));
 assert.ok(direct.includes('sendLock.current=true'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(!helper.includes('SecureStore'));
 assert.ok(!helper.includes('Authorization'));
 assert.ok(!helper.includes('isOnline'));
});
test('v121 touched TypeScript and TSX files parse without diagnostics',()=>{
 for(const [name,source] of [
  ['chatChrome121.ts',helper],['ChatScreen.tsx',group],['DirectChatPanel.tsx',direct],
 ]){
  const kind=name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS;
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
