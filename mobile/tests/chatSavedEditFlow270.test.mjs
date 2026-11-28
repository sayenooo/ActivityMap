import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {allowSavedEditReturn270} from '../chatSavedEditFocus270.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatSavedEditFocus270.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const sample=Object.freeze({
 scope:'event|user|jwt',sessionRevision:7,editIntent:12,
 messageId:'server-msg-9',focusedAtSubmit:true,
});
const check=(...args)=>{
 const defaults=[sample,sample.scope,sample.sessionRevision,sample.editIntent,
   sample.messageId,true,true,true];
 const values=defaults.map((value,i)=>i<args.length?args[i]:value);
 return allowSavedEditReturn270(...values);
};
const block=(s,start,end)=>{
 const a=s.indexOf(start),b=s.indexOf(end,a);
 assert.ok(a>=0&&b>a,'Missing source boundaries: '+start);
 return s.slice(a,b);
};
const groupSave=block(group,'  async function saveGroupEdit(){','  function confirmGroupDelete(');
const privateSave=block(direct,'  async function editOwnMessage(){','  async function reactToDirectMessage(');

test('v270 a confirmed focused edit from the current session may hand off focus',()=>{
 assert.equal(check(),true);
});
test('v270 only the selected original edit ID may return to writing',()=>{
 for(const id of [null,undefined,'','server-msg-10','local-123']){
  assert.equal(check(sample,sample.scope,7,12,id),false);
 }
});
test('v270 cancellation followed by newer Edit invalidates old successful ACK',()=>{
 assert.equal(check(sample,sample.scope,7,13),false);
 assert.equal(check(sample,sample.scope,7,11),false);
});
test('v270 A-B-A cannot replay previous group session revision',()=>{
 assert.equal(check(sample,sample.scope,8),false);
 assert.equal(check(sample,sample.scope,6),false);
});
test('v270 session or peer account change invalidates old ACK',()=>{
 assert.equal(check(sample,'event|other-user|jwt'),false);
 assert.equal(check(sample,'other-event|user|jwt'),false);
 assert.equal(check(sample,'event|user|new-jwt'),false);
});
test('v270 missing session or intent identity fails closed',()=>{
 assert.equal(check(null),false);
 assert.equal(check(undefined),false);
 assert.equal(check(sample,''),false);
 assert.equal(check(sample,undefined),false);
});
test('v270 malformed session revisions are rejected',()=>{
 for(const revision of [-1,1.5,NaN,Infinity,'7',null,undefined])
  assert.equal(check(sample,sample.scope,revision),false);
});
test('v270 malformed edit intent versions fail closed',()=>{
 for(const intent of [-1,1.3,NaN,Infinity,'12',null,undefined])
  assert.equal(check(sample,sample.scope,7,intent),false);
});
test('v270 user dismissing keyboard during request suppresses late reopen',()=>{
 assert.equal(check({...sample,focusedAtSubmit:false}),false);
 assert.equal(check(sample,sample.scope,7,12,sample.messageId,true,true,false),false);
});
test('v270 background/closed chat cannot receive focus from late ACK',()=>{
 assert.equal(check(sample,sample.scope,7,12,sample.messageId,false,true,true),false);
 assert.equal(check(sample,sample.scope,7,12,sample.messageId,true,false,true),false);
});
test('v270 optimistic/local/empty message IDs cannot restore editor',()=>{
 for(const id of ['local-123','']){
  assert.equal(check({...sample,messageId:id},sample.scope,7,12,id),false);
 }
});
test('v270 helper is pure and never stores plaintext, talks to API or invokes focus',()=>{
 for(const text of ['api(', 'fetch(', 'onSend(', 'setDraft(', 'AsyncStorage',
  'SecureStore', '.focus(', 'Keyboard.', 'setTimeout(', 'message.content'])
  assert.ok(!helper.includes(text),text);
});
test('v270 group Save records current edit intent before awaited mutation',()=>{
 assert.ok(groupSave.includes('const savedEditTicket270:SavedEditTicket270={'));
 assert.ok(groupSave.includes('scope:photoScope124,sessionRevision:replyRevision217'));
 assert.ok(groupSave.includes('editIntent:editIntentRevision270.current,messageId:targetId207'));
 assert.ok(groupSave.includes('focusedAtSubmit:editComposerRef181.current?.isFocused()===true'));
 assert.ok(groupSave.indexOf('const savedEditTicket270:SavedEditTicket270=')<
   groupSave.indexOf('const saved288=await onEditMessage(targetId207,text)'));
});
test('v270 group checks current session and matching edit intent after network ACK',()=>{
 assert.ok(groupSave.includes('currentGroupSend202(startedRevision207,mutationOwner207.current)'));
 assert.ok(groupSave.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(groupSave.includes('const sameIntent270=editIntentRevision270.current===savedEditTicket270.editIntent'));
 assert.ok(groupSave.includes('if(sameIntent270){'));
 assert.ok(groupSave.includes('allowSavedEditReturn270('));
 assert.ok(groupSave.includes("editComposerRef181.current?.isFocused()===true"));
 assert.ok(groupSave.includes('setEditingMessage(current=>current?.id===targetId207?null:current)'));
});
test('v270 group only hands focus off on success, not failed Save or manual Cancel',()=>{
 const success=groupSave.indexOf('const saved288=await onEditMessage(targetId207,text)');
 const focus=groupSave.indexOf('if(returnFocus270)cancelEditFocus268.current=');
 const catchAt=groupSave.indexOf('}catch(reason){');
 assert.ok(success>=0&&focus>success&&catchAt>focus);
 assert.ok(groupSave.indexOf("setEditingText('');")<catchAt);
 assert.ok(!groupSave.slice(catchAt).includes('cancelEditFocus268.current='));
 assert.ok(group.includes('editIntentRevision270.current+=1;\n                cancelEditFocus268.current='));
});
test('v270 private Save validates matching server ID before merging',()=>{
 assert.match(privateSave,/if\(!validDirectMessage\(saved\)\|\|saved\.id!==editTarget270\|\|\s*saved\.sender_id!==editingMessage\.sender_id\|\|\s*saved\.sent_at!==editingMessage\.sent_at\|\|!!saved\.deleted_at\)/);
 assert.ok(privateSave.includes("throw Error('Message edit not confirmed.')"));
 assert.ok(privateSave.includes('latestDirectScope167.current===directScope156'));
 assert.ok(privateSave.includes('setMessages(before=>chatEditAck288(editingMessage,saved,'));
 assert.ok(privateSave.includes("?mergeDirectMessages(before,[saved]):before"));
});
test('v270 private late ACK updates history but cannot close a newer Edit intent',()=>{
 const idx=privateSave.indexOf('setMessages(before=>chatEditAck288(editingMessage,saved,');
 const conditional=privateSave.indexOf('if(editIntentRevision270.current===savedEditTicket270.editIntent)',idx);
 const typing=privateSave.indexOf('if(editTypingEpoch288.current!==submittedTypingEpoch288)',conditional);
 assert.ok(typing>conditional);
 assert.ok(privateSave.includes('setEditingMessage(saved); // Rebase unsent typing onto confirmed edit.'));
 const reset=privateSave.indexOf("setEditingMessage(null);setEditingText('');setSelectedMessage(null);");
 assert.ok(idx>=0&&conditional>idx&&reset>conditional);
 assert.ok(privateSave.includes('allowSavedEditReturn270('));
 assert.ok(privateSave.includes('editorStillFocused')===false);
});
test('v270 private Save never dismisses keyboard or overwrites draft on ACK',()=>{
 assert.ok(!privateSave.includes('Keyboard.dismiss()'));
 assert.ok(!privateSave.includes('setDraft('));
 assert.ok(!privateSave.includes('changePrivateDraft130('));
 assert.ok(!privateSave.includes('setReplyTo(null)'));
 assert.ok(privateSave.includes('if(current===instance.current'));
});
test('v270 edit intent epochs advance on new Edit, Reply, Cancel and session switch',()=>{
 for(const src of [group,direct]){
  assert.ok(src.includes('const editIntentRevision270=useRef(0)'));
  assert.ok(src.includes('editIntentRevision270.current+=1;'));
  assert.ok(src.includes('if(returnFocus270)cancelEditFocus268.current='));
 }
 const directReply=block(direct,'  function beginDirectReply(', '  function beginDirectEdit(');
 const directEdit=block(direct,'  function beginDirectEdit(', '  function deleteOwnMessage(');
 assert.ok(directReply.includes('editIntentRevision270.current+=1;'));
 assert.ok(directEdit.includes('editIntentRevision270.current+=1;'));
});
test('v270 existing cancelled-edit focus, Reply, and message Send remain separate',()=>{
 assert.ok(group.includes('shouldRestoreCancelEditFocus268('));
 assert.ok(direct.includes('shouldRestoreCancelEditFocus268('));
 assert.ok(group.includes('chatMenuFocusTarget269('));
 assert.ok(direct.includes('chatMenuFocusTarget269('));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(group.includes('value={composerValue243}'));
 assert.ok(direct.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
});
test('v270 attachment gallery still stages files and requires explicit Send',()=>{
 assert.ok(group.includes("mediaTypes:['images','videos']"));
 assert.ok(group.includes('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,'));
 assert.ok(group.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(group.includes('accessibilityLabel="Send selected attachment"'));
 assert.ok(group.includes('onPress={()=>void sendStagedGallery182()}'));
 assert.ok(group.includes("const stillAuthorized327=()=>isCurrent184()&&galleryRuntime184.current.status==='ACTIVE'"));
 assert.ok(group.includes("MEDIA_UPLOADS_PAUSED && !!onUploadMedia"));
});
test('v270 multiline keyboard, search handoff and stale viewport guards stay enabled',()=>{
 for(const src of [group,direct])assert.ok(src.includes('submitBehavior="newline"'));
 assert.ok(group.includes('cancelGroupReplyJump266()'));
 assert.ok(direct.includes('cancelPendingVirtualJump159()'));
 assert.ok(group.includes('closeSearch();'));
 assert.ok(direct.includes("setSearchOpen(false);setSearchText('');setActiveMatchId(null);"));
});
test('v270 group + direct + helper parse as TypeScript or TSX',()=>{
 for(const [name,source,kind] of [
  ['chatSavedEditFocus270.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
