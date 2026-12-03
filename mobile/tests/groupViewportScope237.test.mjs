import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
import {scopedGroupViewport237} from '../groupViewportScope237.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../groupViewportScope237.ts');
const legacy=read('./chatScrollStability138.test.mjs');

test('v237 same conversation preserves its scroll revision and visible latest state',()=>{
 const a={scope:'group-A|user|token',revision:0};
 assert.strictEqual(nextGroupSendOwner202(a,a.scope),a);
 assert.equal(scopedGroupViewport237({revision:0,value:true},0,false),true);
 assert.equal(scopedGroupViewport237({revision:0,value:4},0,0),4);
});
test('v237 group A -> B hides stale Latest indicator and unread badges',()=>{
 const a={scope:'group-A|user|token',revision:0};
 const b=nextGroupSendOwner202(a,'group-B|user|token');
 assert.equal(b.revision,1);
 assert.equal(scopedGroupViewport237({revision:a.revision,value:true},b.revision,false),false);
 assert.equal(scopedGroupViewport237({revision:a.revision,value:12},b.revision,0),0);
});
test('v237 group A -> B -> A never reuses the old A scroll revision',()=>{
 const a={scope:'group-A|user|token',revision:0};
 const b=nextGroupSendOwner202(a,'group-B|user|token');
 const a2=nextGroupSendOwner202(b,a.scope);
 assert.equal(a2.revision,2);
 assert.equal(scopedGroupViewport237({revision:a.revision,value:8},a2.revision,0),0);
 assert.equal(currentGroupSend202(a.revision,a2),false);
});
test('v237 account and token changes invalidate previous group scroll state',()=>{
 const a={scope:'group-A|user-1|token-1',revision:2};
 const switched=nextGroupSendOwner202(a,'group-A|user-2|token-1');
 const rotated=nextGroupSendOwner202(switched,'group-A|user-2|token-2');
 assert.equal(switched.revision,3);
 assert.equal(rotated.revision,4);
 assert.equal(scopedGroupViewport237({revision:2,value:true},4,false),false);
});
test('v237 future or invalid epochs never leak a prior badge',()=>{
 for(const n of [NaN,Infinity,-Infinity,-1,0.5,'2',null,undefined]){
  assert.equal(scopedGroupViewport237({revision:2,value:9},n,0),0);
 }
 assert.equal(scopedGroupViewport237(null,2,0),0);
 assert.equal(scopedGroupViewport237(undefined,2,0),0);
 assert.equal(scopedGroupViewport237({revision:3,value:9},2,0),0);
});
test('v237 new group immediately re-enables latest-follow without effect timing',()=>{
 const block=screen.slice(screen.indexOf('const nearBottom = useRef(true);'),
   screen.indexOf('const [searchOpen, setSearchOpen]'));
 const scope=block.indexOf('if(nextViewport237!==viewportOwner237.current){');
 const follow=block.indexOf('nearBottom.current=true;');
 const clear=block.indexOf('lastContentHeight138.current=null;');
 assert.ok(scope>=0&&follow>scope&&clear>follow);
 assert.ok(!block.includes('useEffect(()=>'));
});
test('v237 FlatList remounts per revision, not with sensitive authToken as a key',()=>{
 assert.ok(screen.includes('key={viewportRevision237}'));
 assert.ok(!screen.includes('key={viewportScope237}'));
 assert.ok(screen.includes('data={visibleMessages}'));
 assert.ok(screen.includes('keyExtractor={item => item.id}'));
});
test('v237 unread and Latest are render-masked for both number and boolean',()=>{
 assert.ok(screen.includes('const showJumpToLatest=scopedGroupViewport237(latestState237,viewportRevision237,false);'));
 assert.ok(screen.includes('const newIncoming137=scopedGroupViewport237(incomingState237,viewportRevision237,0);'));
 assert.ok(screen.includes("const current=scopedGroupViewport237(previous,viewportRevision237,0);"));
 assert.ok(screen.includes('if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;'));
});
test('v237 stale native scroll, layout and size events cannot mutate new group viewport',()=>{
 const start=screen.indexOf('</ScrollView> : <FlatList<ChatViewMessage>');
 const end=screen.indexOf('onScrollToIndexFailed=',start);
 assert.ok(start>=0&&end>start);
 const block=screen.slice(start,end);
 for(const handler of ['onScroll={event => {','onContentSizeChange={(_width,height) => {','onLayout={() => {']){
  const at=block.indexOf(handler);
  assert.ok(at>=0,handler);
  assert.ok(block.slice(at+handler.length).trimStart().startsWith('if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;'),handler);
 }
 assert.equal(block.split('if(!currentGroupSend202(viewportRevision237,viewportOwner237.current))return;').length-1,3);
 for(const mark of [
  'if(shouldUpdateLatestIndicator135(nearBottom.current,atBottom)){',
  'if(contentHeightChanged138(lastContentHeight138.current,height)){',
  'if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });',
 ])assert.ok(block.includes(mark),mark);
});
test('v237 preserves manual history reading, Latest, unread and composer behavior',()=>{
 for(const token of [
  'nearBottom.current=false;',
  'setShowJumpToLatest(true);',
  'function jumpToLatest() {',
  'setNewIncoming137(0);',
  'countNewIncoming137(previous.rows,messages,userId,!nearBottom.current)',
  'shouldFollowComposer135(searchOpen,nearBottom.current)',
  'accessibilityLabel="Jump to latest message"',
 ])assert.ok(screen.includes(token),token);
});
test('v237 legacy viewport tests reference render-time reset rather than post-render useEffect',()=>{
 assert.ok(legacy.includes('v138/v237 content measurement resets before the next group renders'));
 assert.ok(legacy.includes('key={viewportRevision237}'));
 assert.ok(!legacy.includes("useEffect(()=>{lastContentHeight138.current=null;},[activityId,userId]);"));
});
test('v237 changed TS and TSX sources have no parser diagnostics',()=>{
 for(const [name,content,kind] of [
  ['groupViewportScope237.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
