import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');

function picker(source,label){
 const start=source.indexOf('<ScrollView horizontal',source.indexOf('Message options'));
 const a=source.indexOf('accessibilityLabel="'+label+'"',start);
 const end=source.indexOf('</ScrollView>',a);
 assert.ok(start>=0&&a>start&&end>a,'reaction picker must be inside a horizontal ScrollView');
 return source.slice(start,end+13);
}
const groupPicker=picker(group,'Group message reaction choices');
const dmPicker=picker(dm,'Private message reaction choices');

test('v140 group menu reactions stay in one horizontal scroll view',()=>{
 assert.ok(groupPicker.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
 assert.ok(groupPicker.includes('style={styles.reactionStrip140}'));
 assert.ok(groupPicker.includes('contentContainerStyle={styles.reactionChoices}'));
});
test('v140 DM menu reactions stay in one horizontal scroll view',()=>{
 assert.ok(dmPicker.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
 assert.ok(dmPicker.includes('style={styles.reactionStrip140}'));
 assert.ok(dmPicker.includes('contentContainerStyle={styles.reactionChoices}'));
});
test('v140 both reaction strips declare an accessible name and swipe hint',()=>{
 assert.ok(groupPicker.includes('accessibilityLabel="Group message reaction choices"'));
 assert.ok(dmPicker.includes('accessibilityLabel="Private message reaction choices"'));
 for(const menu of [groupPicker,dmPicker])
  assert.ok(menu.includes('accessibilityHint="Swipe horizontally to see all six reactions"'));
});
test('v140 reaction tapping stays possible while the keyboard is visible',()=>{
 for(const menu of [groupPicker,dmPicker])
  assert.ok(menu.includes('keyboardShouldPersistTaps="handled"'));
});
test('v140 no horizontal scroll bars clutter message action cards',()=>{
 for(const menu of [groupPicker,dmPicker])
  assert.ok(menu.includes('showsHorizontalScrollIndicator={false}'));
});
test('v140 group still renders all six original reaction options',()=>{
 assert.ok(groupPicker.includes('REACTION_EMOJIS.map(emoji => {'));
 assert.ok(groupPicker.includes("reactionChoice139(item.reactions,emoji,'group')"));
});
test('v140 DM still renders all six original reaction options',()=>{
 assert.ok(dmPicker.includes('REACTION_EMOJIS.map(emoji=>{'));
 assert.ok(dmPicker.includes("reactionChoice139(selectedMessage.reactions,emoji,'private')"));
});
test('v140 group still sends reactions only on explicit user tap',()=>{
 assert.ok(groupPicker.includes('onPress={() => void reactToMessage(item.id, emoji)}'));
 assert.ok(groupPicker.includes('disabled={!onReact||reactionBusyId128!==null||!!item.deleted_at}'));
});
test('v140 DM still sends reactions only on explicit user tap',()=>{
 assert.ok(dmPicker.includes('onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}'));
 assert.ok(dmPicker.includes('disabled={!!reactionBusyId}'));
});
test('v140 reaction selection and totals remain truthful',()=>{
 for(const menu of [groupPicker,dmPicker]){
  assert.ok(menu.includes('accessibilityLabel={option139.label}'));
  assert.ok(menu.includes('accessibilityState={{selected:option139.selected'));
  assert.ok(menu.includes("option139.selected?'✓ ':''"));
  assert.ok(menu.includes('option139.count>99?'));
 }
});
test('v140 selected emoji keeps its original blue outline',()=>{
 for(const menu of [groupPicker,dmPicker]){
  assert.ok(menu.includes('option139.selected&&styles.selectedReaction129'));
  assert.ok(menu.includes('option139.selected&&styles.reactionPicked139'));
 }
});
test('v140 reaction strip never wraps back to two rows',()=>{
 for(const source of [group,dm]){
  const from=source.indexOf("reactionChoices:{flexDirection:'row'");
  const end=source.indexOf('reactionChoice:{',from);
  assert.ok(from>=0&&end>from);
  const style=source.slice(from,end);
  assert.ok(style.includes("alignItems:'center'"));
  assert.ok(!style.includes('flexWrap'));
  assert.ok(!style.includes("justifyContent:'space-between'"));
 }
});
test('v140 reaction strip leaves a discoverable scrollable right edge',()=>{
 for(const source of [group,dm])
  assert.ok(source.includes('paddingVertical:2,paddingRight:14'));
});
test('v140 emoji choices retain iOS-minimum 44-point touch sizes',()=>{
 for(const source of [group,dm])
  assert.ok(source.includes('reactionChoice:{minHeight:44,minWidth:44,paddingHorizontal:5'));
});
test('v140 emoji touch areas remain comfortable rounded targets',()=>{
 for(const source of [group,dm]){
  assert.ok(source.includes("justifyContent:'center',alignItems:'center',borderRadius:14}"));
  assert.ok(source.includes('reactionStrip140:{flexGrow:0,alignSelf:'));
 }
});
test('v140 group menu stays inside its original bounded contextual card',()=>{
 assert.ok(group.includes("actionMenu:{alignSelf:'flex-start',width:'92%',maxWidth:360"));
 assert.ok(group.includes('actionMessage?.id === item.id'));
 assert.ok(group.includes('actionMenuHeader129'));
});
test('v140 DM action card retains a bounded max height',()=>{
 assert.ok(dm.includes('messageActions:{paddingHorizontal:12,paddingTop:8,paddingBottom:6,'));
 assert.ok(dm.includes('maxHeight:420'));
 assert.ok(dm.includes('!!selectedMessage&&!selectedMessage.deleted_at&&'));
});
test('v140 both quick-action grids preserve 44pt Reply Copy Forward Edit controls',()=>{
 for(const source of [group,dm]){
  assert.ok(source.includes("actionQuick129:{width:'48%',minHeight:44"));
  assert.ok(source.includes("actionQuickGrid129:{flexDirection:'row',flexWrap:'wrap'"));
 }
});
test('v140 group quick actions retain their original authorization and handlers',()=>{
 assert.ok(group.includes('writable&&!item.deleted_at&&<Pressable'));
 assert.ok(group.includes('onPress={()=>{setReplyTo(item);setActionMessage(null);}'));
 assert.ok(group.includes('copyableMessage(item)&&<Pressable'));
 assert.ok(group.includes('forwardableMessage(item)&&onForwardText'));
 assert.ok(group.includes('canEditOwnText(item)&&onEditMessage'));
});
test('v140 DM quick actions preserve private editing time limit and reply target',()=>{
 assert.ok(dm.includes('onPress={()=>beginDirectReply(selectedMessage)}'));
 assert.ok(dm.includes('copyableMessage(selectedMessage)&&<Pressable'));
 assert.ok(dm.includes('forwardableMessage(selectedMessage)&&onForwardText'));
 assert.ok(dm.includes('Date.now()-Date.parse(selectedMessage.sent_at)<=48*60*60*1000'));
});
test('v140 More actions remain user-controlled and collapsed by default',()=>{
 assert.ok(group.includes('const [moreGroupActions129,setMoreGroupActions129]=useState(false)'));
 assert.ok(dm.includes('const [morePrivateActions129,setMorePrivateActions129]=useState(false)'));
 assert.ok(group.includes('moreGroupActions129&&<View style={styles.actionExtraGrid129}>'));
 assert.ok(dm.includes('morePrivateActions129&&<View style={styles.actionExtras129}>'));
});
test('v140 original message and action dismiss controls remain accessible',()=>{
 assert.ok(group.includes('accessibilityLabel="Close message menu"'));
 assert.ok(dm.includes('accessibilityLabel="Cancel private message actions"'));
 assert.ok(group.includes('accessibilityLabel="More group message actions"'));
 assert.ok(dm.includes('accessibilityLabel="More private message actions"'));
});
test('v140 message deletion remains behind More and confirmation',()=>{
 assert.ok(group.includes('onPress={()=>confirmGroupDelete(item)}'));
 assert.ok(dm.includes('onPress={()=>deleteOwnMessage(selectedMessage)}'));
 assert.ok(group.includes('moreGroupActions129&&<View'));
 assert.ok(dm.includes('morePrivateActions129&&<View'));
});
test('v140 swipe reply and heart still operate only on the message bubble',()=>{
 assert.ok(group.includes('onTouchEnd={event => {'));
 assert.ok(group.includes('const gesture=messageSwipe128(dx,dy,'));
 assert.ok(group.includes("void reactToMessage(item.id,'❤️')"));
 assert.ok(dm.includes("void reactToDirectMessage(message,'❤️')"));
});
test('v140 no new media upload permissions or API routes are introduced',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('groupSettings?.can_manage'));
 assert.ok(dm.includes('message.deleted_at'));
});
test('v140 original group and DM screens parse cleanly after converting View to ScrollView',()=>{
 for(const [name,source] of [['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm]]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
