import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {shouldFollowComposer135,shouldUpdateLatestIndicator135}
 from '../chatComposerViewport135.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../chatComposerViewport135.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');

test('v135 follows newest DM when not searching and already at latest',()=>{
 assert.equal(shouldFollowComposer135(false,true),true);
});
test('v135 an active message search never forces a jump to bottom',()=>{
 assert.equal(shouldFollowComposer135(true,true),false);
});
test('v135 preserves manual scroll position while composer gains focus',()=>{
 assert.equal(shouldFollowComposer135(false,false),false);
});
test('v135 does not move after a manual scroll even when search is open',()=>{
 assert.equal(shouldFollowComposer135(true,false),false);
});
test('v135 unknown or improperly typed search values fail closed',()=>{
 for(const searching of [undefined,null,0,1,'false','true',[],{}])
  assert.equal(shouldFollowComposer135(searching,true),false);
});
test('v135 unknown latest position values fail closed',()=>{
 for(const position of [undefined,null,0,1,'true','false',[],{},NaN])
  assert.equal(shouldFollowComposer135(false,position),false);
});
test('v135 same scrolling state never causes a redundant indicator update',()=>{
 assert.equal(shouldUpdateLatestIndicator135(true,true),false);
 assert.equal(shouldUpdateLatestIndicator135(false,false),false);
});
test('v135 moving from latest to history updates the indicator once',()=>{
 assert.equal(shouldUpdateLatestIndicator135(true,false),true);
 assert.equal(shouldUpdateLatestIndicator135(false,false),false);
});
test('v135 returning to latest hides old-position indicator once',()=>{
 assert.equal(shouldUpdateLatestIndicator135(false,true),true);
 assert.equal(shouldUpdateLatestIndicator135(true,true),false);
});
test('v135 malformed scroll state cannot trigger a fake transition',()=>{
 const bad=[null,undefined,0,1,NaN,Infinity,'true','false',[],{}];
 for(const value of bad){
  assert.equal(shouldUpdateLatestIndicator135(value,true),false);
  assert.equal(shouldUpdateLatestIndicator135(false,value),false);
 }
});
test('v135 DM still uses native iOS keyboard-aware padding',()=>{
 assert.ok(direct.includes('<KeyboardAvoidingView style={styles.root}'));
 assert.ok(direct.includes("behavior={Platform.OS==='ios'?'padding':undefined}"));
 assert.ok(direct.includes('keyboardVerticalOffset={0}'));
});
test('v135 DM layout reanchors to latest after keyboard height change only when safe',()=>{
 const start=direct.indexOf('<FlatList<DirectMessage> ref={scroll}');
 const end=direct.indexOf('renderItem={renderDirectMessage161}',start);
 assert.ok(start>=0&&end>start);
 const list=direct.slice(start,end);
 assert.ok(list.includes('onLayout={event=>{'));
 assert.ok(list.includes('const update152=privateViewportUpdate152('));
 assert.ok(list.includes('lastPrivateViewport152.current,height,searchOpen,followLatest.current'));
 assert.ok(list.includes('if(update152.record)lastPrivateViewport152.current=height;'));
 assert.ok(list.includes('if(update152.reanchor)scroll.current?.scrollToEnd({animated:false})'));
 assert.ok(list.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd'));
 assert.ok(list.includes("keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}"));
});
test('v135/v280 DM composer focus scrolls only from latest and blur clears focus style',()=>{
 const start=direct.indexOf('function handleDirectComposerFocus280(');
 const end=direct.indexOf('  // v274: old rendered outbox actions',start);
 assert.ok(start>=0&&end>start);
 const focus=direct.slice(start,end);
 assert.ok(focus.includes('cancelPendingVirtualJump159();'));
 assert.ok(focus.includes('setInputFocused135(true)'));
 assert.ok(focus.includes('if(follow&&shouldFollowComposer135(searchOpen,followLatest.current))'));
 assert.ok(direct.includes('onFocus={()=>handleDirectComposerFocus280(true)}'));
 assert.ok(direct.includes('onBlur={()=>setInputFocused135(false)}'));
 assert.ok(direct.includes('value={composerValue131}'));
 assert.ok(direct.includes('onChangeText={changePrivateDraft130}'));
});
test('v135 manual DM search and reply navigation stay intact',()=>{
 assert.ok(direct.includes('setSearchText(value.slice(0,100))'));
 assert.ok(direct.includes('setActiveMatchId(null)'));
 assert.ok(direct.includes('action.jumpReply(message.id)'));
 assert.ok(direct.includes('followLatest.current=false'));
 assert.ok(direct.includes('setAtBottom(false)'));
});
test('v135 DM still cannot send an empty or overly long message',()=>{
 assert.match(direct,/disabled=\{!draftReady70\|\|draftLoadError70\|\|!draft\.trim\(\)\|\|sending\|\|\s*draft\.trim\(\)\.length>CHAT_TEXT_LIMIT130\|\|replyUnavailable165\}/);
 assert.ok(direct.includes('draft.trim().length>CHAT_TEXT_LIMIT130||replyUnavailable165}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(direct.includes('submitBehavior="newline"'));
 assert.ok(direct.includes('multiline maxLength={CHAT_TEXT_LIMIT130}'));
});
test('v135 group list remains virtualized with server-supplied visible history',()=>{
 assert.ok(group.includes('<FlatList<ChatViewMessage>'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('keyExtractor={item => item.id}'));
 assert.ok(group.includes('visibleChatMessages<ChatViewMessage>(messages, scopedOutbox202)'));
});
test('v135 group preserves original 90pt boundary but only sets latest on transition',()=>{
 const start=group.indexOf('onScroll={event => {',group.indexOf('<FlatList<ChatViewMessage>'));
 const end=group.indexOf('scrollEventThrottle={80}',start);
 assert.ok(start>=0&&end>start);
 const handler=group.slice(start,end);
 assert.ok(handler.includes('const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 90;'));
 assert.ok(handler.includes('if(shouldUpdateLatestIndicator135(nearBottom.current,atBottom)){'));
 assert.ok(handler.includes('nearBottom.current = atBottom;'));
 assert.ok(handler.includes('setShowJumpToLatest(messages.length > 5 && !atBottom)'));
});
test('v135/v280 group composer focus cancels stale jumps and follows only latest',()=>{
 const start=group.indexOf('function handleGroupComposerFocus280(');
 const end=group.indexOf('  function jumpToLatest() {',start);
 assert.ok(start>=0&&end>start);
 const focus=group.slice(start,end);
 assert.ok(focus.includes('cancelGroupSearchJump145();'));
 assert.ok(focus.includes('cancelGroupReplyJump266();'));
 assert.ok(focus.includes('setMediaToolsOpen121(false);setMediaPanel(null);'));
 assert.ok(focus.includes('setInputFocused135(true)'));
 assert.ok(focus.includes('if(shouldFollowComposer135(searchOpen,nearBottom.current))'));
 assert.ok(focus.includes('list.current?.scrollToEnd({animated:false})'));
 assert.ok(group.includes('onFocus={()=>handleGroupComposerFocus280(true)}'));
 assert.ok(group.includes('onBlur={()=>setInputFocused135(false)}'));
});
test('v135 group continues native iOS keyboard overlap handling',()=>{
 for(const mark of ['chatRootRef.current?.measureInWindow',
  "Keyboard.addListener('keyboardWillChangeFrame'",
  "Keyboard.addListener('keyboardDidShow'",
  'keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined'])
  assert.ok(group.includes(mark),mark);
 assert.ok(group.includes("keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}"));
});
test('v135 group still supports intentional search and reply jumps into history',()=>{
 assert.ok(group.includes('nearBottom.current=false'));
 assert.ok(group.includes('list.current?.scrollToIndex({index,animated:true,viewPosition:0.38})'));
 assert.ok(group.includes('jumpToReply127(item.id)'));
 assert.ok(group.includes('setSelectedMatchId(matches[index].id)'));
});
test('v135 multiline input never sends automatically when pressing Return',()=>{
 for(const ui of [direct,group]){
  assert.ok(ui.includes('submitBehavior="newline"'));
  assert.ok(ui.includes('returnKeyType="default"'));
 }
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
});
test('v135 both composers use an accessible 48-point minimum, rounded pill and focus contrast',()=>{
 assert.ok(direct.includes('input:{flex:1,minWidth:0,borderWidth:1,borderColor:\'#3D3D46\''));
 assert.ok(direct.includes('borderRadius:24,paddingHorizontal:16'));
 assert.ok(direct.includes('minHeight:48,maxHeight:140,fontSize:15'));
 assert.ok(group.includes('messageInput:{flex:1,minWidth:0,minHeight:48,maxHeight:140'));
 assert.ok(direct.includes("inputFocused135:{borderColor:'#7E82F1',backgroundColor:'#30313B'}"));
 assert.ok(group.includes("inputFocused135:{borderColor:'#8581FF',backgroundColor:'#292B39'}"));
 assert.ok(group.includes('accessibilityLabel="Send message"'));
 assert.ok(direct.includes('accessibilityLabel="Send private message"'));
});
test('v135 DM input stays centered and grows for longer multiline messages',()=>{
 assert.ok(direct.includes('textAlignVertical="center" submitBehavior="newline"'));
 assert.ok(direct.includes('maxHeight:140'));
 assert.ok(group.includes('textAlignVertical="center"'));
});
test('v135 group 20h closure and access permissions are unchanged',()=>{
 assert.ok(group.includes("chat.status!=='ACTIVE'"));
 assert.ok(group.includes('Messaging is closed. You can still read the conversation.'));
 assert.ok(group.includes('onReact'));
 assert.ok(group.includes('onDeleteMessage'));
});
test('v135 preserves v131-v134 visual message behavior and no phantom sends',()=>{
 assert.ok(direct.includes('visibleDirectMessages131(messages,scopedPending275)'));
 assert.ok(direct.includes('chatBubbleGrouping134(messages)'));
 assert.ok(group.includes('chatBubbleGrouping134(visibleMessages)'));
 assert.ok(direct.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
});
test('v135 pure guard never sends, fetches, stores private messages or changes identity',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'setMessages(',
  'setDraft(', 'supabase', 'token', 'setInterval(', 'setTimeout(']){
  assert.ok(!helper.includes(forbidden),forbidden);
 }
});
test('v135 utility and both chat screens parse as TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['chatComposerViewport135.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
