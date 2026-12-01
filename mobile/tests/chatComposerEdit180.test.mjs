import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');

test('v180 held group bubble opens actions, ordinary tap does not edit text',()=>{
  assert.ok(group.includes('onLongPress={event => {'));
  assert.ok(group.includes('setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY})'));
  assert.ok(group.includes('onPress={()=>{'));
  assert.ok(group.includes('if(photoIds124.includes(item.id)&&activityId&&authToken){'));
  assert.ok(group.includes('lastGroupTextTap199.current=null;openPhoto124(item.id);return;'));
  assert.ok(!group.includes('else if(mine&&canEditOwnText(item))beginGroupEdit(item)'));
  assert.ok(group.includes('onPress={()=>beginGroupEdit(actionMessage)}'));
});
test('v180 held private bubble opens actions while simple text tap cannot edit',()=>{
  assert.ok(direct.includes('onLongPress={event=>{'));
  assert.ok(direct.includes('setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY})'));
  assert.ok(!direct.includes('action.edit(message)'));
  assert.ok(direct.includes('onPress={()=>beginDirectEdit(selectedMessage)}'));
});
test('v180 group edit uses same composer and preserves existing independent unsent draft',()=>{
  assert.ok(group.includes('value={editingText} onChangeText={setEditingText}'));
  assert.ok(group.includes('value={composerValue243}'));
  assert.ok(group.includes('onChangeText={changeGroupDraft243}'));
  assert.ok(group.includes("setEditingMessage(original286);"));
  assert.ok(group.includes('setEditingText(original286.content);'));
  assert.ok(group.includes('setReplyTo(null);'));
  assert.ok(group.includes('onPress={()=>void saveGroupEdit()}'));
  assert.ok(group.includes('onPress={sendSelectedReply}'));
  assert.ok(group.includes('disabled={editBusy||!editingText.trim()||editingText.trim().length>CHAT_TEXT_LIMIT130}'));
  assert.ok(!group.includes('<View style={styles.editBox}>'));
});
test('v180 direct edit uses existing composer without touching saved unsent text',()=>{
  assert.match(direct,/value=\{editingText\} onChangeText=\{value=>\{\s*editTypingEpoch288\.current\+=1;setEditingText\(value\);/);
  assert.ok(direct.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
  assert.ok(direct.includes('onPress={()=>void editOwnMessage()}'));
  assert.ok(direct.includes('onPress={()=>void send()}'));
  assert.ok(direct.includes('disabled={mutating||!editingText.trim()||'));
  assert.ok(!direct.includes('<View style={styles.editBox}>'));
  assert.ok(direct.includes('setReplyTo(null);setSelectedMessage(null);'));
});
test('v180 cancel edit never sends, edits or destroys the unsent composer',()=>{
 for(const source of [group,direct]){
  assert.ok(source.includes('setEditingMessage(null);setEditingText(\'\');'));
 }
 assert.ok(group.includes('accessibilityLabel="Cancel group message edit"'));
 assert.ok(direct.includes('accessibilityLabel="Cancel private message edit"'));
 assert.ok(!group.includes('onPress={()=>{setEditingMessage(null);setEditingText(\'\');onDraftChange('));
 assert.ok(!direct.includes('onPress={()=>{setEditingMessage(null);setEditingText(\'\');setDraft('));
});
test('v180 final TSX parser guard including contextual menu',()=>{
 for(const file of ['ChatScreen.tsx','DirectChatPanel.tsx','MessageActionPopover180.tsx']){
  const source=read('../'+file);
  const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
