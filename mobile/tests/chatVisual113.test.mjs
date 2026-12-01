import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {AM108} from '../activityMapTheme108.ts';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const app=read('../App.tsx');

test('v178 message screens use an intentional night palette without altering global AM108 tokens',()=>{
 assert.equal(AM108.ink,'#121A33');
 assert.equal(AM108.primary,'#245BFF');
 assert.ok(group.includes("import {AM108} from './activityMapTheme108'"));
 assert.ok(dm.includes("import {AM108} from './activityMapTheme108'"));
 assert.ok(group.includes("root:{flex:1,backgroundColor:'#121315'}"));
 assert.ok(dm.includes("root:{flex:1,backgroundColor:'#121315'}"));
});
test('v178 headers retain noninteractive rails with night-safe contrast',()=>{
 for(const source of [group,dm]){
  assert.ok(source.includes('headerRail113'));
  assert.ok(source.includes('pointerEvents="none" style={styles.headerRail113}'));
  assert.ok(source.includes("backgroundColor:'#3A3543'"));
  assert.ok(source.includes(source===group?"backgroundColor:'#17181D'":"backgroundColor:'#202125'"));
 }
});
test('v113 group title keeps verified member-directory entry and private subtitle',()=>{
 assert.ok(group.includes('groupChatHeader98(chat.status,membersOpen,membersLoading,'));
 assert.ok(group.includes('onLoadMembers ? <Pressable accessibilityRole="button"'));
 assert.ok(group.includes('style={styles.headerTitle98}'));
 assert.ok(group.includes('headerTitle98:{flex:1,minWidth:0,minHeight:44'));
 assert.ok(group.includes('numberOfLines={1}>{groupHeader98.subtitle}</Text>'));
 assert.ok(group.includes("accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}"));
});
test('v113 details of a group conversation are never inferred from message text',()=>{
 assert.ok(group.includes('eventPreview99 && <View style={styles.eventCard99}>'));
 assert.ok(group.includes('eventCardToggle99'));
 assert.ok(group.includes('onOpenActivityDetails99'));
 assert.ok(group.includes('canShowChat')||group.includes('Messaging is closed. You can still read the conversation.'));
 assert.ok(group.includes('GroupMediaBubble186'));
 assert.ok(read('../groupMediaPresentation186.ts').includes('Photo awaiting organizer review'));
});
test('v113 group and direct message bubbles use contrast-safe owned versus received treatment',()=>{
 assert.ok(group.includes("ownBubble:{backgroundColor:'#5754D9'"));
 assert.ok(group.includes("otherBubble:{backgroundColor:'#262830'"));
 assert.ok(group.includes("ownText: { color: 'white' }"));
 assert.ok(dm.includes('mine:{alignSelf:'));
 assert.ok(dm.includes("mine:{alignSelf:'flex-end',backgroundColor:'#525BE7'"));
 assert.ok(dm.includes('theirs:{alignSelf:'));
 assert.ok(dm.includes("theirs:{alignSelf:'flex-start',backgroundColor:'#29292F'"));
 assert.ok(dm.includes("theirText:{color:'#F6F5F8'"));
});
test('v113 messages keep actual sender names, times, delivery status and failures',()=>{
 assert.ok(group.includes('getSenderName(item)'));
 assert.ok(group.includes('displayMessageTime(item.sent_at)'));
 assert.ok(group.includes('Not confirmed'));
 assert.ok(group.includes("accessibilityLabel={failedAction272==='copy'"));
 assert.ok(group.includes("import {failedGroupAction201} from './failedGroupAction201';"));
 assert.ok(dm.includes('message.sender_id===userId'));
 assert.ok(dm.includes('message.deleted_at'));
});
test('v113 group swipe-to-reply and edit/long-press actions are still wired',()=>{
 assert.ok(group.includes("const gesture=messageSwipe128(dx,dy,"));
 assert.ok(group.includes('setReplyTo(item); setActionMessage(null)'));
 assert.ok(group.includes('onLongPress={event => {'));
 assert.ok(group.includes('onPress={()=>beginGroupEdit(actionMessage)}'));
 assert.ok(group.includes('onPress={()=>void saveGroupEdit()}'));
});
test('v113 private swipe replies and secure edit controls remain wired',()=>{
 assert.ok(dm.includes("const gesture=messageSwipe128(dx,dy,"));
 assert.ok(dm.includes('action.reply(message)'));
 assert.ok(dm.includes('onPress={()=>beginDirectEdit(selectedMessage)}'));
 assert.ok(dm.includes('setSelectedMessage(message)'));
 assert.ok(dm.includes('selectedMessage.sender_id===userId&&<Pressable'));
});
test('v113 reaction chips share accessible rounded styles but preserve selection',()=>{
 assert.ok(group.includes("reactionBadge:{backgroundColor:'#34343B'"));
 assert.ok(group.includes("ownReactionBadge:{borderColor:'#7E6A93'"));
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
 assert.ok(dm.includes("reactionBadge:{backgroundColor:'#34343B'"));
 assert.ok(dm.includes("myReactionBadge:{borderColor:'#7E6A93'"));
});
test('v113 replies distinguish quoted content in both group and direct chats',()=>{
 assert.ok(group.includes("ownReplyQuote:{backgroundColor:'#4F4166'"));
 assert.ok(group.includes('composerReply:{flexDirection:'));
 assert.ok(group.includes('onPress={() => setReplyTo(null)'));
 assert.ok(dm.includes("replyQuoteMine:{backgroundColor:'#4147AE'"));
 assert.ok(dm.includes('replyComposer:{paddingHorizontal:'));
 assert.ok(dm.includes('onPress={()=>setReplyTo(null)'));
});
test('v113 group message composer accommodates real iPhone keyboard resizing',()=>{
 assert.ok(group.includes('chatRootRef.current?.measureInWindow'));
 assert.ok(group.includes('keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'));
 assert.ok(group.includes('keyboardDismissMode={Platform.OS === \'ios\' ? \'interactive\' : \'on-drag\'}'));
 assert.ok(group.includes('returnKeyType="default"'));
 assert.ok(group.includes('submitBehavior="newline"'));
 assert.ok(group.includes('multiline'));
});
test('v113 send still uses original callbacks and disabled empty states',()=>{
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(group.includes('disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}'));
 assert.ok(dm.includes('onPress={()=>void send()}'));
 assert.ok(dm.includes('disabled={!draftReady70||draftLoadError70||!draft.trim()||sending||'));
  assert.ok(dm.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
  assert.ok(dm.includes('const replyUnavailable165=!!replyTo&&!replyPreviewTarget163;'));
 assert.ok(dm.includes('sendLock.current=true'));
 assert.ok(dm.includes('onChangeText={changePrivateDraft130}'));
});
test('v113 input and send targets are at least 48pt on narrow phones',()=>{
 assert.ok(group.includes('messageInput:{flex:1,minWidth:0,minHeight:48'));
 assert.ok(group.includes("send:{backgroundColor:'#7677FF',minWidth:48,minHeight:48"));
 // v135 increases the multiline maximum height but keeps the 48pt tap target.
 assert.ok(dm.includes('paddingVertical:11,minHeight:48,maxHeight:140'));
 assert.ok(dm.includes("send:{minHeight:48,minWidth:48,backgroundColor:'#777BFF'"));
 assert.ok(group.includes("sendText:{color:'#FFFFFF',fontWeight:'900'"));
});
test('v113 search and refresh are still available without new data requests',()=>{
 assert.ok(group.includes("accessibilityLabel={searchOpen ? 'Close message search' : 'Search messages'}"));
 assert.ok(group.includes('findMessageMatches('));
 assert.ok(dm.includes('accessibilityLabel="Search private messages"'));
 assert.ok(dm.includes('accessibilityLabel="Refresh private chat"'));
 assert.ok(dm.includes('Search only the latest 100 loaded messages'));
});
test('v113 group read-only mode never turns into sendable mode for the sake of style',()=>{
 assert.ok(group.includes('Messaging is closed. You can still read the conversation.'));
 assert.ok(group.includes('!membersOpen && (writable'));
 assert.ok(group.includes('MEDIA_UPLOADS_PAUSED'));
 assert.ok(group.includes('isSafeGifUrl(gifUrl)'));
});
test('v113 private chat remains private and does not expose event invitations as confirmed bookings',()=>{
 assert.ok(dm.includes('Only you and your friend can read this conversation.'));
 assert.ok(dm.includes('Preview only · Check current availability in Explore'));
 assert.ok(dm.includes('onFindActivity72(invitation72.title)'));
 assert.ok(dm.includes('onPress={()=>setReplyTo(null)'));
});
test('v113 existing navigation keeps two distinct chat entrypoints and new styling does not add APIs',()=>{
 assert.ok(app.includes('<UnifiedChatsPanel key={userId}'));
 assert.ok(app.includes('onOpenPrivate={peer => {profileChatOrigin329.current=null;setDirectPeer(peer);}}'));
 assert.ok(app.includes('onOpenChat={openExploreChat227}'));
 for(const source of [group,dm]){
  assert.ok(!source.includes('/api/v113'));
  assert.ok(!source.includes('requestForegroundPermissions'));
 }
});
test('v113 all touched TSX source parses cleanly',()=>{
 for(const [name,source] of [['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm]]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
