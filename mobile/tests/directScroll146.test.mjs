import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {contentHeightChanged138} from '../chatScrollStability138.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const stable=read('../chatScrollStability138.ts');

test('v146 first positive DM content height can establish initial anchor',()=>{
 assert.equal(contentHeightChanged138(null,425),true);
});
test('v146 repeated native size event does not trigger another anchor',()=>{
 assert.equal(contentHeightChanged138(425,425),false);
});
test('v146 subpoint keyboard animation noise is ignored',()=>{
 assert.equal(contentHeightChanged138(425,425.2),false);
 assert.equal(contentHeightChanged138(425,425.99),false);
});
test('v146 one physical point increase is a real size change',()=>{
 assert.equal(contentHeightChanged138(425,426),true);
});
test('v146 shrinking after media/reply changes is also significant',()=>{
 assert.equal(contentHeightChanged138(600,520),true);
});
test('v146 relative changes are measured against LAST accepted height',()=>{
 let last=425,changes=0;
 for(const h of [425.2,425.5,425.99,426.2,426.4,426.9]){
   if(contentHeightChanged138(last,h)){last=h;changes++;}
 }
 assert.equal(changes,1);
 assert.equal(last,426.2);
});
test('v146 invalid native dimensions never enable a reanchor',()=>{
 for(const h of [0,-2,NaN,Infinity,-Infinity,null,undefined,'425',{},[]])
   assert.equal(contentHeightChanged138(425,h),false,String(h));
});
test('v146 invalid previous height never enables a reanchor',()=>{
 for(const h of [0,-2,NaN,Infinity,-Infinity,undefined,'425'])
   assert.equal(contentHeightChanged138(h,425),false,String(h));
});
test('v146 near-bottom updates remain driven by actual scroll events',()=>{
 assert.ok(direct.includes('const bottom=directNearLatest132('));
 assert.ok(direct.includes('if(followLatest.current!==bottom){'));
 assert.ok(direct.includes('followLatest.current=bottom;setAtBottom(bottom);'));
});
test('v156 DM viewport uses a native virtualized FlatList and 80ms throttle',()=>{
 assert.ok(direct.includes('<FlatList<DirectMessage> ref={scroll}'));
 assert.ok(direct.includes('scrollEventThrottle={80}'));
 assert.ok(direct.includes("keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'}"));
});
test('v146 content-size callback gates scrolling on accepted height changes',()=>{
 const start=direct.indexOf('onContentSizeChange={(_width,height)=>{');
 const end=direct.indexOf('// v135:',start);
 assert.ok(start>=0&&end>start);
 const code=direct.slice(start,end);
 assert.ok(code.includes('contentHeightChanged138(lastPrivateHeight146.current,height)'));
 assert.ok(code.includes('lastPrivateHeight146.current=height;'));
 assert.ok(code.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false})'));
 assert.ok(!code.includes('scrollToEnd({animated:true})'));
});
test('v146/v152 height caches reset together on authenticated DM scope changes',()=>{
 assert.ok(direct.includes('const lastPrivateHeight146=useRef<number|null>(null);'));
 assert.ok(direct.includes('const lastPrivateViewport152=useRef<number|null>(null);'));
 // Both independent native measurements must be cleared within the same
 // user/peer/token-scoped effect, never by an unrelated render or account.
 const reset=direct.match(/useEffect\(\(\)=>\{\s*lastPrivateHeight146\.current=null;\s*lastPrivateViewport152\.current=null;\s*\},\[peerId,userId,token\]\);/);
 assert.ok(reset,'Both scroll height caches must reset for a new authenticated DM scope');
});
test('v146 search navigation explicitly preserves reader position',()=>{
 const start=direct.indexOf('function navigateSearch(direction:-1|1)');
 const end=direct.indexOf('useEffect(()=>{',start);
 assert.ok(start>=0&&end>start);
 const code=direct.slice(start,end);
 assert.ok(direct.includes('followLatest.current=false;setAtBottom(false);'));
 assert.ok(code.includes('jumpToVerifiedDirect156(selected.id,0.3);'));
 assert.ok(direct.includes('scroll.current?.scrollToIndex({index,animated:true,viewPosition});'));
 assert.ok(code.includes('const selected=searchMatches[next];'));
});
test('v146 no results cannot create a history navigation',()=>{
 const code=direct.slice(direct.indexOf('function navigateSearch(direction:-1|1)'),direct.indexOf('useEffect(()=>{',direct.indexOf('function navigateSearch(direction:-1|1)')));
 assert.ok(code.includes('if(searchMatches.length===0)return;'));
});
test('v146 search cannot silently fetch or expand the history',()=>{
 assert.ok(direct.includes('findMessageMatches(messages,searchText)'));
 assert.ok(direct.includes('renderItem={renderDirectMessage161}'));
 assert.ok(!direct.includes('/me/direct-messages/search'));
});
test('v146 manual scrolling still governs Latest and clears incoming counter at bottom',()=>{
 assert.ok(direct.includes('followLatest.current=bottom;setAtBottom(bottom);'));
 assert.ok(direct.includes('if(bottom)setNewIncoming137(0);'));
 assert.ok(direct.includes('accessibilityLabel="Jump to latest private message"'));
});
test('v146 Reply and day jumps still force intentional history-reading mode',()=>{
 assert.ok(direct.includes('function scrollToPrivateReply127(messageId:string){'));
 assert.ok(direct.includes('jumpToVerifiedDirect156(messageId,0.3);'));
 assert.ok(direct.includes('followLatest.current=false;setAtBottom(false);'));
 assert.ok(direct.includes('action.jumpReply(message.id);'));
 assert.ok(direct.includes('loadedDayChoices141(messages,messageChrome132)'));
});
test('v146 keyboard layout handling remains nonanimated and preserves search position',()=>{
 assert.ok(direct.includes('if(follow&&shouldFollowComposer135(searchOpen,followLatest.current))'));
 assert.ok(direct.includes('scroll.current?.scrollToEnd({animated:false});'));
 assert.ok(direct.includes("behavior={Platform.OS==='ios'?'padding':undefined}"));
});
test('v146 DM refresh and optimistic outbox are unchanged',()=>{
 assert.ok(direct.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(direct.includes('setPendingDirect131(rows=>markDirectOutbox131('));
 assert.ok(direct.includes('visibleDirectMessages131(messages,scopedPending275)'));
});
test('v146 group virtualization is intentionally not changed',()=>{
 assert.ok(group.includes('<FlatList<ChatViewMessage>'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('onScrollToIndexFailed={info => {'));
});
test('v146 helper remains pure, without network or storage',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setTimeout(','setInterval('])
   assert.ok(!stable.includes(forbidden),forbidden);
});
test('v146 modified DM component still parses as TSX',()=>{
 const file=ts.createSourceFile('DirectChatPanel.tsx',direct,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
