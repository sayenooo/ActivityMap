import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {contentHeightChanged138} from '../chatScrollStability138.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../chatScrollStability138.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');

test('v138 first valid group height permits the initial anchor',()=>{
 assert.equal(contentHeightChanged138(null,480),true);
});
test('v138 same native height never repeats an automatic scroll',()=>{
 assert.equal(contentHeightChanged138(480,480),false);
});
test('v138 a height increase >= 1 point warrants the bottom reanchor',()=>{
 assert.equal(contentHeightChanged138(480,481),true);
});
test('v138 a height shrink >= 1 point warrants a bottom reanchor',()=>{
 assert.equal(contentHeightChanged138(481,480),true);
});
test('v138 fractional subpixel noise does not cause another scroll',()=>{
 assert.equal(contentHeightChanged138(480,480.25),false);
 assert.equal(contentHeightChanged138(480,480.999),false);
});
test('v138 1-point accumulated change passes after an ignored subpixel event',()=>{
 assert.equal(contentHeightChanged138(480,480.4),false);
 assert.equal(contentHeightChanged138(480,481.2),true);
});
test('v138 positive fractional heights are supported, not truncated',()=>{
 assert.equal(contentHeightChanged138(480.2,481.5),true);
 assert.equal(contentHeightChanged138(480.2,480.5),false);
});
test('v138 a zero height never becomes a scroll target',()=>{
 assert.equal(contentHeightChanged138(null,0),false);
 assert.equal(contentHeightChanged138(10,0),false);
});
test('v138 negative native dimensions never enable scrolling',()=>{
 assert.equal(contentHeightChanged138(null,-30),false);
 assert.equal(contentHeightChanged138(10,-30),false);
});
test('v138 NaN and infinite next heights never enable scrolling',()=>{
 for(const n of [NaN,Infinity,-Infinity]){
  assert.equal(contentHeightChanged138(null,n),false);
  assert.equal(contentHeightChanged138(10,n),false);
 }
});
test('v138 malformed current heights never enable a scroll',()=>{
 for(const n of [undefined,null,{},[],false,true,'400']){
  assert.equal(contentHeightChanged138(null,n),false);
 }
});
test('v138 malformed previous heights fail closed',()=>{
 for(const n of [undefined,NaN,Infinity,-Infinity,0,-10,{},[],true,'400']){
  assert.equal(contentHeightChanged138(n,400),false);
 }
});
test('v138 a valid positive old height can shrink to a positive next height',()=>{
 assert.equal(contentHeightChanged138(9999,1),true);
});
test('v138 a valid height never scrolls when next is exactly the same',()=>{
 for(const h of [1,20,300,1000.25]){
  assert.equal(contentHeightChanged138(h,h),false);
 }
});
test('v138 helper is deterministic and never owns a network dependency',()=>{
 assert.equal(contentHeightChanged138(400,500),contentHeightChanged138(400,500));
 for(const banned of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'setMessages(',
  'Keyboard.', 'onSend(', 'request(', 'setTimeout('])
  assert.ok(!helper.includes(banned),banned);
});
test('v138 group native list remains virtualized with stable server IDs',()=>{
 assert.ok(group.includes('<FlatList<ChatViewMessage>'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('keyExtractor={item => item.id}'));
});
test('v138 new resize handler gates the scroll on changed height',()=>{
 assert.ok(group.includes('onContentSizeChange={(_width,height) => {'));
 assert.ok(group.includes('if(contentHeightChanged138(lastContentHeight138.current,height)){'));
 assert.ok(group.includes('lastContentHeight138.current=height;'));
});
test('v138 auto-follow remains disabled during message search and manual history reading',()=>{
 assert.ok(group.includes('if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });'));
 assert.ok(group.includes('if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });'));
 assert.ok(group.includes('nearBottom.current=false;'));
});
test('v138 only intentional Latest tap animates; content size events are not animated',()=>{
 const start=group.indexOf('onContentSizeChange={(_width,height) => {');
 const end=group.indexOf('onLayout={() => {',start);
 assert.ok(start>=0&&end>start);
 const code=group.slice(start,end);
 assert.ok(code.includes('scrollToEnd({ animated: false })'));
 assert.ok(!code.includes('scrollToEnd({ animated: true })'));
 assert.ok(group.includes('list.current?.scrollToEnd({ animated: true })'));
});
test('v138 faster latest visibility uses 80ms native scroll throttling',()=>{
 assert.ok(group.includes('scrollEventThrottle={80}'));
 assert.ok(direct.includes('scrollEventThrottle={80}'));
 assert.ok(!group.includes('scrollEventThrottle={200}'));
});
test('v138/v237 content measurement resets before the next group renders',()=>{
 assert.ok(group.includes('const lastContentHeight138=useRef<number|null>(null);'));
 assert.ok(group.includes("const viewportScope237=[activityId??'',userId??'',authToken??''].join('|');"));
 assert.ok(group.includes('if(nextViewport237!==viewportOwner237.current){'));
 assert.ok(group.includes('lastContentHeight138.current=null;'));
 assert.ok(group.includes('key={viewportRevision237}'));
});
test('v138 preserves the keyboard viewport reanchor and search selection',()=>{
 assert.ok(group.includes('onLayout={() => {'));
 assert.ok(group.includes('if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false })'));
 assert.ok(group.includes('shouldFollowComposer135(searchOpen,nearBottom.current)'));
 assert.ok(group.includes('list.current?.scrollToIndex({index,animated:true,viewPosition:0.38})'));
});
test('v138 existing 90-point latest-state threshold remains unchanged',()=>{
 assert.ok(group.includes('const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 90;'));
 assert.ok(group.includes('if(shouldUpdateLatestIndicator135(nearBottom.current,atBottom)){'));
 assert.ok(group.includes('setShowJumpToLatest(messages.length > 5 && !atBottom)'));
});
test('v138 incoming count from v137 keeps its own verified server logic',()=>{
 assert.ok(group.includes('countNewIncoming137(previous.rows,messages,userId,!nearBottom.current)'));
 assert.ok(group.includes('setNewIncoming137(0)'));
 assert.ok(group.includes('Latest messages ↓{newIncoming137>0?'));
});
test('v138 safe reply, reaction, and send controls remain untouched',()=>{
 assert.ok(group.includes('const replyPlan127=rowChrome136?.replyPlan??null;'));
 assert.ok(group.includes('jumpToReply127(item.id)'));
 assert.ok(group.includes('messageSwipe128(dx,dy'));
 assert.ok(group.includes('accessibilityLabel="Send message"'));
 assert.ok(group.includes("chat.status!=='ACTIVE'"));
});
test('v138 independent private chat retains nonanimated stable bottom follow',()=>{
 assert.ok(direct.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false})'));
 assert.ok(direct.includes('followLatest.current=false;setAtBottom(false);'));
 assert.ok(direct.includes('accessibilityLabel="Jump to latest private message"'));
});
test('v138 new helper, modified group and prior tests remain valid TS/TSX',()=>{
 for(const [name,source,kind] of [
  ['chatScrollStability138.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX]
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
