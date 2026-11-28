import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const overlay=read('../MessageActionPopover180.tsx');

test('v183 group Reply from context actions focuses the existing composer after popup closes',()=>{
 assert.ok(group.includes('const replyComposerRef183=useRef<React.ComponentRef<typeof TextInput>>(null)'));
 assert.ok(group.includes('const menuFocus269=useRef<ChatMenuFocusTicket269|null>(null)'));
 assert.ok(group.includes("kind:'reply',scope:photoScope124,revision:menuRevision218,"));
 assert.ok(group.includes('setReplyTo(original286);setActionMessage(null);'));
 assert.ok(group.includes('chatMenuFocusTarget269(pending,photoScope124,'));
 assert.ok(group.includes("else if(target==='reply')replyComposerRef183.current?.focus();"));
 assert.ok(group.includes('replyComposerRef183.current?.focus()'));
 assert.ok(group.includes('ref={replyComposerRef183}'));
 assert.ok(group.includes('menuFocus269.current=null;'));
});

test('v183 direct Reply focuses only for its live authorized conversation',()=>{
 assert.ok(dm.includes('const replyComposerRef183=useRef<React.ComponentRef<typeof TextInput>>(null)'));
 assert.ok(dm.includes('const menuFocus269=useRef<ChatMenuFocusTicket269|null>(null)'));
 assert.ok(dm.includes('onPress={()=>beginDirectReply(selectedMessage,true)}'));
 assert.ok(dm.includes('chatMenuFocusTarget269(pending,directScope156,0,'));
 assert.ok(dm.includes("else if(target==='reply')replyComposerRef183.current?.focus();"));
 assert.ok(dm.includes('replyComposerRef183.current?.focus()'));
 assert.ok(dm.includes('ref={replyComposerRef183}'));
 assert.ok(dm.includes('menuFocus269.current=null;'));
});

test('v183 swipe-to-Reply opens the keyboard without an extra tap or send',()=>{
 assert.ok(group.includes('setReplyTo(item); setActionMessage(null);\n                replyComposerRef183.current?.focus();'));
 assert.ok(dm.includes('if(!fromContextMenu)replyComposerRef183.current?.focus();'));
 assert.ok(dm.includes("if(action?.scope===directScope156)action.reply(message);"));
 assert.ok(group.includes("if(gesture==='reply'){"));
 assert.ok(dm.includes("if(gesture==='reply'){"));
 const groupSwipe=group.slice(group.indexOf("if(gesture==='reply'){"),
   group.indexOf("}else if(gesture==='heart'){"));
 assert.ok(!groupSwipe.includes('onSend('));
 assert.ok(!groupSwipe.includes('sendSelectedReply()'));
});

test('v183 Reply does not send, erase drafts, or reuse edit composer refs',()=>{
 for(const screen of [group,dm]){
  assert.ok(screen.includes('const editComposerRef181=useRef<React.ComponentRef<typeof TextInput>>(null)'));
  assert.ok(screen.includes('const replyComposerRef183=useRef<React.ComponentRef<typeof TextInput>>(null)'));
  assert.ok(screen.includes('onDismiss={()=>{')||screen.includes('onDismiss={() => {'));
 }
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(group.includes('value={composerValue243}'));
 assert.ok(dm.includes('onPress={()=>void send()}'));
 assert.ok(dm.includes('value={composerValue131}'));
 assert.ok(!overlay.includes('onSend('));
});

test('v183 account and peer switches clear pending reply focus',()=>{
 assert.ok(group.includes('menuFocus269.current=null;\n  },[activityId,userId,authToken]);'));
 assert.ok(dm.includes('menuFocus269.current=null;\n  },[peer.user_id,userId,token]);'));
 assert.ok(group.includes('if(!isForeground||!currentGroupSend202(menuRevision218,mutationOwner207.current))return;'));
 assert.ok(group.includes('setActionMessage(null);setMessageAnchor180(null);'));
 assert.ok(dm.includes('onClose={()=>{setSelectedMessage(null);setMessageAnchor180(null);}'));
});

test('v183 gallery picker no longer uploads on selection (old test regression)',()=>{
 const mediaTest=read('./galleryMedia.test.mjs');
 assert.ok(mediaTest.includes('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,'));
 assert.ok(mediaTest.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(mediaTest.includes('Send selected attachment'));
 const select=group.indexOf('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,');
 const upload=group.indexOf('await onUploadMedia(item.asset,stillAuthorized327)');
 assert.ok(select>=0&&upload>select);
 assert.ok(group.includes("const stillAuthorized327=()=>isCurrent184()&&galleryRuntime184.current.status==='ACTIVE'"));
 assert.ok(!mediaTest.includes("chat.includes('onUploadMedia(asset)')"));
});

test('v183 changed chat screens still parse as TSX',()=>{
 for(const [name,source] of [['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm]]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
