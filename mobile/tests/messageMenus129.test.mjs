import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const popover=read('../MessageActionPopover180.tsx');
const placement=read('../messagePopoverPosition180.ts');
const groupMenu=group.slice(group.indexOf('<MessageActionPopover180'));
const directMenu=dm.slice(dm.indexOf('<MessageActionPopover180'));

test('v180 group actions live next to a long-pressed bubble, not inline in the FlatList',()=>{
 assert.ok(group.includes('onLongPress={event => {'));
 assert.ok(group.includes('setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY})'));
 assert.ok(group.includes('<MessageActionPopover180 visible={!!actionMessage&&!membersOpen&&messageScope180===photoScope124}'));
 assert.ok(!group.includes('actionMessage?.id === item.id && <View'));
 assert.ok(group.includes('accessibilityLabel="Group message context menu"'));
 assert.ok(groupMenu.includes('actionMenuPreview129'));
 assert.ok(!groupMenu.includes('Message options'));
});
test('v180 group reaction choices remain before actions and retain selected counts',()=>{
 assert.ok(groupMenu.indexOf('REACTION_EMOJIS.map(emoji =>')<groupMenu.indexOf('actionQuickGrid129'));
 assert.ok(groupMenu.includes("reactionChoice139(actionMessage.reactions,emoji,'group')"));
 assert.ok(groupMenu.includes('accessibilityState={{selected:option139.selected'));
 assert.ok(groupMenu.includes('disabled={!canReactMenu206}'));
 assert.ok(group.includes('const reactionLocked218=groupReactionLocked218('));
 assert.ok(groupMenu.includes('selectedReaction129'));
});
test('v180 group actions preserve actual reply, copy, forward, edit permission gates',()=>{
 for(const label of ['Reply to selected message','Copy group message','Forward group message','Edit own group message'])
  assert.ok(groupMenu.includes(`accessibilityLabel="${label}"`),label);
 assert.ok(groupMenu.includes('setReplyTo(original286);setActionMessage(null);'));
 assert.ok(groupMenu.includes('const original286=resolveGroupMenuAction285(actionMessage);'))
 assert.ok(groupMenu.includes('copyableMessage(actionMessage)'));
 assert.ok(groupMenu.includes('forwardableMessage(actionMessage)&&onForwardText'));
 assert.ok(groupMenu.includes('canEditOwnText(actionMessage)&&onEditMessage'));
});
test('v180 group restricted actions still require verified event privileges',()=>{
 assert.ok(groupMenu.includes('copyableMessage(actionMessage)&&activityId&&authToken'));
 assert.ok(groupMenu.includes('groupSettings?.can_manage&&!actionMessage.deleted_at'));
 assert.ok(groupMenu.includes("actionMessage.media.status==='pending'&&groupSettings?.can_manage"));
 assert.ok(groupMenu.includes('(actionMessage.sender_id===userId||groupSettings?.can_manage)'));
 assert.ok(groupMenu.includes("accessibilityLabel={groupSettings.pinned_message_id===actionMessage.id?'Unpin message':'Pin message'}"));
 assert.ok(groupMenu.includes('accessibilityLabel="Approve group media"'));
 assert.ok(groupMenu.includes('accessibilityLabel="Remove group media"'));
 assert.ok(groupMenu.includes('accessibilityLabel="Save group message"'));
});
test('v181 destructive group actions appear directly but still require confirmation',()=>{
 assert.ok(groupMenu.indexOf('<View style={styles.actionExtraGrid129}>')<groupMenu.indexOf('accessibilityLabel="Delete own group message"'));
 assert.ok(groupMenu.includes('onPress={()=>confirmGroupDelete(actionMessage)}'));
 assert.ok(groupMenu.includes('onPress={()=>confirmRemoveMedia208(actionMessage.id)}'));
 assert.ok(group.includes("Alert.alert('Remove attachment?'"));
 assert.ok(group.includes('function confirmGroupDelete(message:ChatMessage)'));
 assert.ok(group.includes("Alert.alert('Delete message?'"));
});
test('v180 private long press opens the same anchored component, not a bottom sheet',()=>{
 assert.ok(dm.includes('onLongPress={event=>{'));
 assert.ok(dm.includes('setMessageAnchor180({x:event.nativeEvent.pageX,y:event.nativeEvent.pageY})'));
 assert.ok(dm.includes('<MessageActionPopover180 visible={!!selectedMessage&&!selectedMessage.deleted_at&&messageScope180===directScope156}'));
 assert.ok(!dm.includes('<View style={styles.messageActions}>'));
 assert.ok(dm.includes('accessibilityLabel="Private message context menu"'));
 assert.ok(!directMenu.includes('Message options'));
});
test('v180 private reaction picker and message actions are still secure',()=>{
 assert.ok(directMenu.indexOf('REACTION_EMOJIS.map(emoji=>')<directMenu.indexOf('actionQuickGrid129'));
 assert.ok(directMenu.includes("reactionChoice139(selectedMessage.reactions,emoji,'private')"));
 assert.ok(directMenu.includes('onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}'));
 for(const label of ['Reply to private message','Copy private message','Forward private message',
  'Edit own private message','Save private message','Delete own private message'])
  assert.ok(directMenu.includes(`accessibilityLabel="${label}"`),label);
 assert.ok(directMenu.includes('Date.now()-Date.parse(selectedMessage.sent_at)<=48*60*60*1000'));
 assert.ok(dm.includes("Alert.alert('Delete message?'"));
});
test('v181 all authorized actions appear in one scrolling popover with full-width touch rows',()=>{
 for(const source of [group,dm]){
  assert.ok(source.includes("actionQuickGrid129:{flexDirection:'column',gap:1}"));
  assert.ok(source.includes("actionQuick129:{width:'100%',minHeight:44"));
 }
 assert.ok(groupMenu.includes('<View style={styles.actionExtraGrid129}>'));
 assert.ok(directMenu.includes('<View style={styles.actionExtras129}>'));
 assert.ok(!groupMenu.includes('More options'));
 assert.ok(!directMenu.includes('More options'));
 assert.ok(!group.includes('setMoreGroupActions129'));
 assert.ok(!dm.includes('setMorePrivateActions129'));
});
test('v180 anchored overlay is dismissible and stays inside phone bounds',()=>{
 assert.ok(popover.includes('<Modal visible={visible} animationType="fade" transparent'));
 assert.ok(popover.includes('onRequestClose={onClose}'));
 assert.ok(popover.includes('accessibilityLabel="Dismiss message actions"'));
 assert.ok(placement.includes('Math.max(48,h-menuHeight-16)'));
 assert.ok(popover.includes("position:'absolute'"));
 assert.ok(group.includes('if(!isForeground||!currentGroupSend202(menuRevision218,mutationOwner207.current))return;'));
 assert.ok(group.includes('setActionMessage(null);setMessageAnchor180(null);'));
 assert.ok(dm.includes('onClose={()=>{setSelectedMessage(null);setMessageAnchor180(null);}'));
});
test('v180 authentication, sending, draft and gallery safeguards remain unchanged',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(group.includes('onReact(messageId,emoji,quickAdd240)'));
 assert.ok(dm.includes('sendLock.current=true'));
 assert.ok(dm.includes('onPress={()=>void send()}'));
 assert.ok(!popover.includes('api('));
 assert.ok(!popover.includes('SecureStore'));
});
test('v180 messenger TSX still parses',()=>{
 for(const [name,source] of [
  ['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm],['MessageActionPopover180.tsx',popover]]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
