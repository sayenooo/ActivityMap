import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {attachmentOptions122,pinnedStrip122} from '../chatSurface122.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../chatSurface122.ts');
const PIN='11111111-1111-4111-8111-111111111111';

test('v122 no pinned ID means no banner, no jump and no invented message',()=>{
 for(const bad of [null,undefined,'', 'not-a-message-id','abc','1'.repeat(100)]){
  assert.deepEqual(pinnedStrip122(bad,null),{visible:false,canJump:false,preview:''});
 }
});
test('v122 an authorized old pin stays visible without fabricating loaded history',()=>{
 assert.deepEqual(pinnedStrip122(PIN,null),{
  visible:true,canJump:false,
  preview:'Older pinned message · Not in recent history',
 });
});
test('v122 an actually loaded pinned message may jump to its real row',()=>{
 assert.deepEqual(pinnedStrip122(PIN,{content:'Meeting room 301'}),{
  visible:true,canJump:true,preview:'Meeting room 301',
 });
});
test('v122 a deleted or moderated pinned message does not expose its content',()=>{
 const deleted=pinnedStrip122(PIN,{content:'Secret',deleted_at:'2026-11-19T10:00:00Z'});
 const pending=pinnedStrip122(PIN,{content:'Secret',media:{kind:'photo',status:'pending'}});
 assert.equal(deleted.preview,'Message unavailable');
 assert.equal(pending.preview,'Attachment awaiting review');
 assert.equal(deleted.canJump,true,'the already-loaded row exists even if deleted');
 assert.ok(!JSON.stringify(pending).includes('Secret'));
});
test('v122 stale, malformed or forged UUID pin metadata cannot expose a preview',()=>{
 for(const bad of ['00000000-0000-0000-0000-000000000000',
  'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', '  '+PIN, PIN+'suffix']){
  assert.equal(pinnedStrip122(bad,{content:'Sensitive'}).visible,false);
 }
});
test('v122 text-only messenger allows only real Sticker and GIF actions',()=>{
 assert.deepEqual(attachmentOptions122(true,false,true),
  {stickers:true,gif:true,gallery:false,available:true});
});
test('v122 paused iPhone upload is never presented as usable even when API exists',()=>{
 assert.deepEqual(attachmentOptions122(false,true,true),
  {stickers:false,gif:false,gallery:false,available:false});
 assert.equal(attachmentOptions122(true,true,true).gallery,false);
});
test('v122 native gallery is available only after explicit flag and existing upload capability',()=>{
 assert.equal(attachmentOptions122(true,true,false).gallery,true);
 assert.equal(attachmentOptions122(false,true,false).available,true);
 assert.equal(attachmentOptions122(false,false,false).available,false);
});
test('v122 malformed truthy values never imply media capabilities',()=>{
 assert.deepEqual(attachmentOptions122(null,{},true),
  {stickers:false,gif:false,gallery:false,available:false});
});
test('v122 pinned banner shows missing loaded message safely while retaining admin Unpin',()=>{
 assert.ok(group.includes('const pin122=pinnedStrip122(groupSettings?.pinned_message_id,pinnedMessage)'));
 assert.ok(group.includes('!membersOpen && pin122.visible'));
 assert.ok(group.includes('accessibilityState={{disabled:!pin122.canJump}}'));
 assert.ok(group.includes('disabled={!pin122.canJump}'));
 assert.ok(group.includes('if(!pinnedMessage)return;'));
 assert.ok(group.includes('{pin122.preview}'));
 assert.ok(group.includes('accessibilityLabel="Unpin group message"'));
 assert.ok(group.includes('groupSettings?.can_manage'));
});
test('v122 tray reveals only existing working media capability and can close explicitly',()=>{
 assert.ok(group.includes('attachmentOptions122(!!onSendMedia,!!onUploadMedia,MEDIA_UPLOADS_PAUSED)'));
 assert.ok(group.includes('mediaToolsOpen121 && attachments122.available'));
 assert.ok(group.includes('attachments122.stickers && <Pressable'));
 assert.ok(group.includes('attachments122.gif && <Pressable'));
 assert.ok(group.includes('attachments122.gallery && <Pressable'));
 assert.ok(group.includes('accessibilityLabel="Close attachment menu"'));
 assert.ok(group.includes('attachments122.available && <Pressable'));
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
});
test('v122 one-handed attachment and GIF panels close on explicit taps',()=>{
 assert.ok(group.includes('accessibilityLabel="Close stickers"'));
 assert.ok(group.includes('accessibilityLabel="Close GIF panel"'));
 assert.ok(group.includes("setMediaPanel('stickers');setMediaToolsOpen121(false);"));
 assert.ok(group.includes("setMediaPanel('gif');setMediaToolsOpen121(false);"));
 assert.ok(group.includes('Keyboard.dismiss();setMediaToolsOpen121(open=>!open);'));
 assert.ok(group.includes('setMediaToolsOpen121(false);setMediaPanel(null);'));
 assert.ok(group.includes('onFocus={()=>handleGroupComposerFocus280(true)}'));
 assert.ok(group.includes('if(shouldFollowComposer135(searchOpen,nearBottom.current))'));
});
test('v122 successful GIF or sticker shares close panels; failed sends do not claim success',()=>{
 const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
   group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
 assert.ok(action.includes('if(!currentGroupSend202(startedRevision211,mediaOwner211.current))return;'));
 assert.ok(action.includes("if(success){\n        setMediaPanel(null);setMediaToolsOpen121(false);setGifUrl('');"));
 assert.ok(action.includes('If not confirmed, keep the user'));
 assert.ok(action.includes('setMediaBusyRevision211(null);'));
 assert.ok(!action.includes('void onSendMedia(content);'),'do not duplicate a media request');
 assert.ok(group.includes('disabled={!isSafeGifUrl(gifUrl) || mediaBusy || busy}'));
});
test('v122 chat submission and failure safety stay unchanged',()=>{
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(group.includes('submitGuard.current === content) return;'));
 assert.ok(group.includes('submitGuard.current = content;'));
 assert.ok(group.includes("onDraftChange('')"));
 assert.ok(group.includes('message.id === localId && message.ownerRevision202 === startedRevision202'));
 assert.ok(group.includes("Not confirmed. Check the chat before sending again."));
 assert.ok(group.includes('!membersOpen && (writable'));
 assert.ok(group.includes('keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'));
});
test('v122 helper makes no network requests, permission changes or private persistent writes',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'Authorization',
  'service_role', 'setInterval(', 'request('])assert.ok(!helper.includes(forbidden),forbidden);
});
test('v122 code still parses as TypeScript and TSX',()=>{
 for(const [name,source,kind] of [
  ['chatSurface122.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX]
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});

test('v122 disabled iPhone photo/video control is explained rather than silently offered',()=>{
 assert.ok(group.includes('MEDIA_UPLOADS_PAUSED && !!onUploadMedia && <Text'));
 assert.ok(group.includes('Photo/video sending is paused by default on iPhone. Beta testing is optional.'));
 assert.ok(group.includes('style={styles.mediaPaused122}'));
 assert.ok(group.includes('attachments122.gallery && <Pressable'));
});
