import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {privateFailedScrollOffset279} from '../privateFailedScrollOffset279.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../privateFailedScrollOffset279.ts');
const screen=read('../DirectChatPanel.tsx');
const fallback=(failed,average,expected,count)=>
  privateFailedScrollOffset279(failed,average,expected,count);

test('v279 matching, authorized native index yields bounded offset',()=>{
 assert.equal(fallback(3,42,3,20),126);
 assert.equal(fallback(10,55.5,10,100),555);
});
test('v279 index zero can safely fall back to offset zero',()=>{
 assert.equal(fallback(0,0,0,10),0);
 assert.equal(fallback(0,30,0,10),0);
});
test('v279 a stale failure after a new Reply destination cannot move scroll',()=>{
 assert.equal(fallback(4,50,6,20),null);
 assert.equal(fallback(0,50,6,20),null);
});
test('v279 missing native average never silently resets viewport to start',()=>{
 for(const value of [undefined,null,NaN,Infinity,-Infinity,'50',{}])
  assert.equal(fallback(3,value,3,20),null);
});
test('v279 zero height for non-first index does not snap to top',()=>{
 assert.equal(fallback(3,0,3,20),null);
});
test('v279 a negative native height never scrolls',()=>{
 assert.equal(fallback(3,-1,3,20),null);
});
test('v279 overflowing or extreme native heights never scroll to unbounded offsets',()=>{
 assert.equal(fallback(3,1e308,3,20),null);
 assert.equal(fallback(3,700001,3,20),null);
 assert.equal(fallback(3,10000,3,20),30000);
 assert.equal(fallback(1,2_000_000,1,20),2_000_000);
 assert.equal(fallback(2,1_000_001,2,20),null);
});
test('v279 only an existing committed row index can move viewport',()=>{
 assert.equal(fallback(10,42,10,10),null);
 assert.equal(fallback(-1,42,-1,10),null);
 assert.equal(fallback(1,42,1,1),null);
 assert.equal(fallback(0,42,0,0),null);
});
test('v279 malformed or out-of-contract row counts fail closed',()=>{
 for(const count of [undefined,null,'20',-1,0,1.5,NaN,Infinity,201,{}])
  assert.equal(fallback(1,40,1,count),null);
});
test('v279 invalid reported failed indices fail closed',()=>{
 for(const index of [undefined,null,'1',true,false,-1,1.5,NaN,Infinity,{}])
  assert.equal(fallback(index,40,1,20),null);
});
test('v279 invalid expected indices fail closed',()=>{
 for(const index of [undefined,null,'1',-1,1.5,NaN,Infinity,{}])
  assert.equal(fallback(1,40,index,20),null);
});
test('v279 exact equality required even for two valid nonzero indices',()=>{
 assert.equal(fallback(2,40,1,20),null);
});
test('v279 helper never makes network, storage, or UI side effects',()=>{
 for(const unsafe of ['fetch(', 'api(', 'AsyncStorage','SecureStore',
  'Clipboard.', 'console.', 'scrollToOffset(', 'setTimeout(', 'token'])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v279 Direct uses only verified current-session native callbacks',()=>{
 const start=screen.indexOf('onScrollToIndexFailed={info=>{');
 const end=screen.indexOf('keyboardDismissMode=',start);
 const handler=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(handler.includes('if(!isForeground||latestDirectScope167.current!==directScope156||'));
 assert.ok(handler.includes('committed.scope!==directScope156||followLatest.current)return;'));
 assert.ok(handler.includes('const retry=directJumpRetry156('));
 assert.ok(handler.includes('privateFailedScrollOffset279('));
 assert.ok(handler.includes('info.index,info.averageItemLength,retry.index,committed.rows.length'));
 assert.ok(handler.includes('if(offset279===null)return;'));
 assert.ok(handler.indexOf('if(offset279===null)return;')<
  handler.indexOf('pendingVirtualJump156.current=retry.next;'));
 assert.ok(handler.indexOf('if(offset279===null)return;')<
  handler.indexOf('scroll.current?.scrollToOffset('));
 assert.ok(!handler.includes('offset:Number.isFinite(estimated)?Math.max(0,estimated):0'));
});
test('v279 only the valid measured offset is applied, not an arbitrary zero',()=>{
 const start=screen.indexOf('onScrollToIndexFailed={info=>{');
 const end=screen.indexOf('keyboardDismissMode=',start);
 const handler=screen.slice(start,end);
 assert.ok(handler.includes('scroll.current?.scrollToOffset({offset:offset279,animated:false});'));
 assert.equal((handler.match(/scroll\.current\?\.scrollToOffset\(/g)||[]).length,1);
});
test('v279 delayed replay still uses the committed target identity, session and foreground',()=>{
 const start=screen.indexOf('onScrollToIndexFailed={info=>{');
 const end=screen.indexOf('keyboardDismissMode=',start);
 const handler=screen.slice(start,end);
 assert.ok(handler.includes('privateVirtualReplayIndex159('));
 assert.ok(handler.includes('expected,pendingVirtualJump156.current,'));
 assert.ok(handler.includes('if(fresh!==null&&isForeground&&latestDirectScope167.current===directScope156)'));
});
test('v279 user dragging continues to cancel active native jump retries',()=>{
 const start=screen.indexOf('onScrollBeginDrag={()=>{');
 const end=screen.indexOf('onScrollToIndexFailed={info=>{',start);
 const block=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(block.includes('pendingVirtualJump156.current=null;'));
 assert.ok(block.includes('clearTimeout(virtualJumpTimer156.current);'));
});
test('v279 search/reply navigation retains exact loaded authenticated target validation',()=>{
 assert.ok(screen.includes('const index=directVisibleIndex156(messages,messageId);'));
 assert.ok(screen.includes('const retry=directJumpRetry156('));
 assert.ok(screen.includes('pendingVirtualJump156.current={'));
 assert.ok(screen.includes('scope:directScope156,viewPosition,retries:0,'));
});
test('v279 helper and Direct component parse as TypeScript and TSX',()=>{
 for(const [path,source,kind] of [
  ['privateFailedScrollOffset279.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
