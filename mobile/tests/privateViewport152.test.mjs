import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {privateViewportUpdate152} from '../privateViewport152.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const dm=read('../DirectChatPanel.tsx');
const gate=read('../privateViewport152.ts');
const viewport=read('../chatComposerViewport135.ts');
const scroll=read('../chatScrollStability138.ts');
const check=(previous,next,searching,following)=>privateViewportUpdate152(previous,next,searching,following);

test('v152 initial measured viewport can safely anchor at latest',()=>{
 assert.deepEqual(check(null,650,false,true),{record:true,reanchor:true});
});
test('v152 initial measured viewport records but never scrolls during search',()=>{
 assert.deepEqual(check(null,650,true,true),{record:true,reanchor:false});
});
test('v152 initial measurement while reading history cannot jump',()=>{
 assert.deepEqual(check(null,650,false,false),{record:true,reanchor:false});
});
test('v152 initial measurement while searching older history stays in place',()=>{
 assert.deepEqual(check(null,650,true,false),{record:true,reanchor:false});
});
test('v152 duplicate native onLayout never schedules a reanchor',()=>{
 assert.deepEqual(check(650,650,false,true),{record:false,reanchor:false});
});
test('v152 duplicate onLayout while searching does not alter previous size',()=>{
 assert.deepEqual(check(650,650,true,true),{record:false,reanchor:false});
});
test('v152 subpoint iPhone animation noise cannot reanchor',()=>{
 for(const height of [650.001,650.25,650.5,650.99,649.99,649.5,649.001])
  assert.deepEqual(check(650,height,false,true),{record:false,reanchor:false},String(height));
});
test('v152 exactly one physical point of growth can reanchor safely',()=>{
 assert.deepEqual(check(650,651,false,true),{record:true,reanchor:true});
});
test('v152 exactly one physical point of shrinkage can reanchor safely',()=>{
 assert.deepEqual(check(650,649,false,true),{record:true,reanchor:true});
});
test('v152 keyboard opening follows actual viewport shrink only at latest',()=>{
 assert.deepEqual(check(650,360,false,true),{record:true,reanchor:true});
});
test('v152 keyboard closing follows actual viewport growth only at latest',()=>{
 assert.deepEqual(check(360,650,false,true),{record:true,reanchor:true});
});
test('v152 keyboard opening must not override a deliberate history scroll',()=>{
 assert.deepEqual(check(650,360,false,false),{record:true,reanchor:false});
});
test('v152 keyboard animation while searching records size but never follows',()=>{
 assert.deepEqual(check(650,360,true,true),{record:true,reanchor:false});
});
test('v152 malformed zero viewport never erases good layout baseline',()=>{
 assert.deepEqual(check(650,0,false,true),{record:false,reanchor:false});
});
test('v152 negative viewport never erases good layout baseline',()=>{
 assert.deepEqual(check(650,-100,false,true),{record:false,reanchor:false});
});
test('v152 nonfinite viewport never triggers scrolling',()=>{
 for(const value of [NaN,Infinity,-Infinity])
  assert.deepEqual(check(650,value,false,true),{record:false,reanchor:false});
});
test('v152 missing, string, object and boolean heights fail closed',()=>{
 for(const value of [undefined,null,'650',{},[],true,false])
  assert.deepEqual(check(650,value,false,true),{record:false,reanchor:false});
});
test('v152 malformed previous sizes fail closed instead of guessing state',()=>{
 for(const value of [undefined,0,-1,NaN,Infinity,'650',{},false])
  assert.deepEqual(check(value,650,false,true),{record:false,reanchor:false});
});
test('v152 search must be literal false to permit an auto-reanchor',()=>{
 for(const searching of [null,undefined,0,1,'',{},[]])
  assert.deepEqual(check(650,700,searching,true),{record:true,reanchor:false});
});
test('v152 follow-latest must be literal true to permit an auto-reanchor',()=>{
 for(const following of [null,undefined,0,1,'true','',{},[]])
  assert.deepEqual(check(650,700,false,following),{record:true,reanchor:false});
});
test('v152 reading history records changed size so closing search cannot replay jump',()=>{
 let accepted=650,scrolls=0;
 for(const [next,searching,follow] of [
  [360,true,false],[360,false,false],[360,false,true],[650,false,true]
 ]){
  const update=check(accepted,next,searching,follow);
  if(update.record)accepted=next;
  if(update.reanchor)scrolls++;
 }
 assert.equal(accepted,650);
 assert.equal(scrolls,1);
});
test('v152 100 identical layout callbacks cause only one accepted anchor',()=>{
 let accepted=null,scrolls=0;
 for(let i=0;i<100;i++){
  const update=check(accepted,650,false,true);
  if(update.record)accepted=650;
  if(update.reanchor)scrolls++;
 }
 assert.equal(scrolls,1);
});
test('v152 resetting the height on account switch permits the new initial layout',()=>{
 assert.deepEqual(check(650,650,false,true),{record:false,reanchor:false});
 assert.deepEqual(check(null,650,false,true),{record:true,reanchor:true});
});
test('v152 helper is pure and has no persistent account, storage or network state',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
  'setTimeout(', 'setInterval(', 'useEffect(', 'useRef(', 'new Map(', 'userId','token'])
  assert.ok(!gate.includes(forbidden),forbidden);
});
test('v152 combines the existing one-point guard and composer-follow policy',()=>{
 assert.ok(gate.includes("import {contentHeightChanged138} from './chatScrollStability138.ts';"));
 assert.ok(gate.includes("import {shouldFollowComposer135} from './chatComposerViewport135.ts';"));
 assert.ok(gate.includes('const record=contentHeightChanged138(previousHeight,nextHeight);'));
 assert.ok(gate.includes('reanchor:record&&shouldFollowComposer135(searching,followingLatest)'));
 assert.ok(scroll.includes('Math.abs(next-previous)>=1'));
 assert.ok(viewport.includes('searching===false&&followingLatest===true'));
});
test('v152 native onLayout accepts height and checks guard before scrolling',()=>{
 const start=dm.indexOf('onLayout={event=>{',dm.indexOf('<FlatList<DirectMessage> ref={scroll}'));
 const end=dm.indexOf('}>',start);
 assert.ok(start>=0&&end>start);
 const block=dm.slice(start,end);
 assert.ok(block.includes('const height=event.nativeEvent.layout.height;'));
 assert.ok(block.includes('privateViewportUpdate152('));
 assert.ok(block.includes('if(update152.record)lastPrivateViewport152.current=height;'));
 assert.ok(block.includes('if(update152.reanchor)scroll.current?.scrollToEnd({animated:false});'));
});
test('v152 scope reset covers both content and viewport height caches',()=>{
 assert.ok(dm.includes('lastPrivateHeight146.current=null;'));
 assert.ok(dm.includes('lastPrivateViewport152.current=null;'));
 assert.ok(dm.includes('},[peerId,userId,token]);'));
});
test('v152 existing content-size guard and manual history scrolling remain',()=>{
 assert.ok(dm.includes('contentHeightChanged138(lastPrivateHeight146.current,height)'));
 assert.ok(dm.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false})'));
 assert.ok(dm.includes('followLatest.current=false;setAtBottom(false);'));
 assert.ok(dm.includes('scrollEventThrottle={80}'));
});
test('v152 outgoing sends and latest marker retain original behavior',()=>{
 assert.ok(dm.includes('followLatest.current=true;setAtBottom(true);setNewIncoming137(0);'));
 assert.ok(dm.includes('followLatest.current=bottom;setAtBottom(bottom);'));
 assert.ok(dm.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(dm.includes('visibleDirectMessages131(messages,pendingDirect131)'));
});
test('v152 both helper and DM screen parse as TS and TSX',()=>{
 for(const [name,source,kind] of [
  ['privateViewport152.ts',gate,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX]
 ]){
  const file=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')),[],name);
 }
});
