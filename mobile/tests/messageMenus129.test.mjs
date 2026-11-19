import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');

test('v129 group menu is contextual, anchored to only the selected message',()=>{
 assert.ok(group.includes('actionMessage?.id === item.id'));
 assert.ok(group.includes('actionMenuHeader129'));
 assert.ok(group.includes('actionMenuPreview129'));
 assert.ok(group.includes('numberOfLines={1}'));
 assert.ok(group.includes('accessibilityLabel="Close message menu"'));
});
test('v129 group reactions are first and indicate owned emojis',()=>{
 const menu=group.slice(group.indexOf('actionMessage?.id === item.id'));
 assert.ok(menu.indexOf('REACTION_EMOJIS.map(emoji =>')<menu.indexOf('actionQuickGrid129'));
 assert.ok(menu.includes('accessibilityState={{selected:!!item.reactions?.find'));
 assert.ok(menu.includes('reactionBusyId128!==null'));
 assert.ok(menu.includes('selectedReaction129'));
});
test('v129 group primary actions contain existing reply, copy, forward, edit without nesting',()=>{
 const menu=group.slice(group.indexOf('actionMessage?.id === item.id'));
 assert.ok(menu.includes('actionQuickGrid129'));
 for(const label of ['Reply to selected message','Copy group message','Forward group message','Edit own group message'])
  assert.ok(menu.includes(`accessibilityLabel="${label}"`));
 assert.ok(menu.includes('setReplyTo(item);setActionMessage(null);'));
 assert.ok(menu.includes('copyableMessage(item)'));
 assert.ok(menu.includes('forwardableMessage(item)&&onForwardText'));
 assert.ok(menu.includes('canEditOwnText(item)&&onEditMessage'));
});
test('v129 group extra tools are an explicit disclosure, not permanently displayed',()=>{
 assert.ok(group.includes('const [moreGroupActions129,setMoreGroupActions129]=useState(false)'));
 assert.ok(group.includes('accessibilityLabel="More group message actions"'));
 assert.ok(group.includes('accessibilityState={{expanded:moreGroupActions129}}'));
 assert.ok(group.includes('moreGroupActions129&&<View style={styles.actionExtraGrid129}>'));
 assert.ok(group.includes('},[actionMessage?.id,photoScope124]);'));
 assert.ok(group.includes('setActionMessage(null);},[activityId,userId,authToken]'));
});
test('v129 group save, pin and media moderation retain authorization gating',()=>{
 assert.ok(group.includes('copyableMessage(item)&&activityId&&authToken'));
 assert.ok(group.includes('groupSettings?.can_manage&&!item.deleted_at'));
 assert.ok(group.includes("item.media.status==='pending'&&groupSettings?.can_manage"));
 assert.ok(group.includes('(mine||groupSettings?.can_manage)'));
 assert.ok(group.includes('accessibilityLabel="Save group message"'));
 assert.ok(group.includes('accessibilityLabel="Approve group media"'));
 assert.ok(group.includes('accessibilityLabel="Remove group media"'));
 assert.ok(group.includes("accessibilityLabel={groupSettings.pinned_message_id===item.id?'Unpin message':'Pin message'}"));
});
test('v129 destructive group actions remain in More and require confirmation',()=>{
 const menu=group.slice(group.indexOf('actionMessage?.id === item.id'));
 assert.ok(menu.indexOf('moreGroupActions129&&<View')<menu.indexOf('accessibilityLabel="Delete own group message"'));
 assert.ok(menu.includes('onPress={()=>confirmGroupDelete(item)}'));
 assert.ok(menu.includes("onPress={()=>Alert.alert('Remove attachment?'"));
 assert.ok(menu.includes('actionDanger129'));
});
test('v129 DM menu appears only for a loaded selected undeleted message',()=>{
 assert.ok(dm.includes('!!selectedMessage&&!selectedMessage.deleted_at&&'));
 assert.ok(dm.includes('actionHeader129'));
 assert.ok(dm.includes('actionPreview129'));
 assert.ok(dm.includes('accessibilityLabel="Cancel private message actions"'));
});
test('v129 DM emoji picker appears ahead of action grid',()=>{
 const menu=dm.slice(dm.indexOf('!!selectedMessage&&!selectedMessage.deleted_at&&'));
 assert.ok(menu.indexOf('REACTION_EMOJIS.map(emoji=>')<menu.indexOf('actionQuickGrid129'));
 assert.ok(menu.includes('reactToDirectMessage(selectedMessage,emoji)'));
 assert.ok(menu.includes('accessibilityState={{selected:!!selectedMessage.reactions?.find'));
 assert.ok(menu.includes('disabled={!!reactionBusyId}'));
});
test('v129 DM primary actions keep reply, copy, forward and time-limited own edit',()=>{
 for(const label of ['Reply to private message','Copy private message',
  'Forward private message','Edit own private message'])
  assert.ok(dm.includes(`accessibilityLabel="${label}"`));
 assert.ok(dm.includes('onPress={()=>beginDirectReply(selectedMessage)}'));
 assert.ok(dm.includes('copyableMessage(selectedMessage)'));
 assert.ok(dm.includes('forwardableMessage(selectedMessage)&&onForwardText'));
 assert.ok(dm.includes('Date.now()-Date.parse(selectedMessage.sent_at)<=48*60*60*1000'));
});
test('v129 private Save and Delete are discoverable but collapsed by default',()=>{
 assert.ok(dm.includes('const [morePrivateActions129,setMorePrivateActions129]=useState(false)'));
 assert.ok(dm.includes('accessibilityLabel="More private message actions"'));
 assert.ok(dm.includes('accessibilityState={{expanded:morePrivateActions129}}'));
 assert.ok(dm.includes('morePrivateActions129&&<View style={styles.actionExtras129}>'));
 assert.ok(dm.includes('accessibilityLabel="Save private message"'));
 assert.ok(dm.includes('accessibilityLabel="Delete own private message"'));
 assert.ok(dm.includes('onPress={()=>deleteOwnMessage(selectedMessage)}'));
 assert.ok(dm.includes('},[selectedMessage?.id,peerId,userId]);'));
});
test('v129 both menus have at least 44 point touch targets and small-device grids',()=>{
 for(const screen of [group,dm]){
  assert.ok(screen.includes('actionQuickGrid129:{flexDirection:'));
  assert.ok(screen.includes("width:'48%',minHeight:44"));
  assert.ok(screen.includes('actionMoreToggle129:{minHeight:44'));
  assert.ok(screen.includes('selectedReaction129'));
  assert.ok(screen.includes('← Swipe for ❤️ · Swipe → to reply'));
 }
 assert.ok(dm.includes('maxHeight:420'));
 assert.ok(group.includes("width:'92%',maxWidth:360"));
});
test('v129 existing authenticated send, reply, edit and reaction flows are unchanged',()=>{
 assert.ok(group.includes('async function reactToMessage('));
 assert.ok(group.includes('onReact(messageId,emoji)'));
 assert.ok(group.includes('beginGroupEdit(item)'));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(dm.includes('function beginDirectReply(message:DirectMessage)'));
 assert.ok(dm.includes('async function reactToDirectMessage('));
 assert.ok(dm.includes('setMessages(rows=>rows.map(row=>row.id===message.id'));
 assert.ok(dm.includes("onPress={()=>void send()}"));
});
test('v129 leaves attachment upload suspension and user permissions intact',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('groupSettings?.can_manage'));
 assert.ok(dm.includes('message.deleted_at'));
 assert.ok(!group.includes('fetch(\'https://telegram.org'));
 assert.ok(!dm.includes('fetch(\'https://telegram.org'));
});
test('v129 edited screens remain parseable TypeScript/TSX',()=>{
 for(const [filename,content] of [['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm]]){
  const ast=ts.createSourceFile(filename,content,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
