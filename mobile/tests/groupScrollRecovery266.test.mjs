import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupFailedScrollOffset266} from '../groupFailedScrollOffset266.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupFailedScrollOffset266.ts');
const screen=read('../ChatScreen.tsx');

test('v266 valid active reply failure returns measured offset',()=>{
 assert.equal(groupFailedScrollOffset266(3,42,3,10),126);
});
test('v266 first row and zero-length unmeasured row are valid fallbacks',()=>{
 assert.equal(groupFailedScrollOffset266(0,40,0,10),0);
 assert.equal(groupFailedScrollOffset266(2,0,2,10),0);
});
test('v266 cancelled old reply cannot move viewport to different index',()=>{
 assert.equal(groupFailedScrollOffset266(5,30,7,20),null);
 assert.equal(groupFailedScrollOffset266(0,30,1,20),null);
});
test('v266 stale native failure cannot jump out of loaded row range',()=>{
 assert.equal(groupFailedScrollOffset266(9,25,9,9),null);
 assert.equal(groupFailedScrollOffset266(0,25,0,0),null);
});
test('v266 negative or malformed target never produces fallback offset',()=>{
 for(const expected of [-1,1.5,NaN,Infinity,-Infinity,'1',null])
  assert.equal(groupFailedScrollOffset266(1,20,expected,10),null);
});
test('v266 failed native index must be an exact safe integer',()=>{
 for(const value of [-1,1.1,NaN,Infinity,'1',true,null,undefined])
  assert.equal(groupFailedScrollOffset266(value,20,1,10),null);
});
test('v266 invalid average row sizes are rejected',()=>{
 for(const length of [-1,NaN,Infinity,-Infinity,'10',null,undefined])
  assert.equal(groupFailedScrollOffset266(1,length,1,10),null);
});
test('v266 overflowing multiplication never creates an infinite scroll',()=>{
 assert.equal(groupFailedScrollOffset266(3,1e308,3,5),null);
 assert.equal(groupFailedScrollOffset266(1,1e308,1,5),1e308);
});
test('v266 malformed or zero row counts do not authorize fallback',()=>{
 for(const count of [-1,0,1.4,NaN,Infinity,'5',false,null])
  assert.equal(groupFailedScrollOffset266(1,20,1,count),null);
});
test('v266 helper does not store, send or fetch private conversation text',()=>{
 for(const term of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
 'setTimeout(', 'setDraft(', 'onSend(', 'message.content', 'authToken'])
  assert.ok(!helper.includes(term),term);
});
test('v266 manual group drag clears both search and reply retries',()=>{
 const start=screen.indexOf('onScrollBeginDrag={()=>{');
 const end=screen.indexOf('onScroll={event => {',start);
 const gesture=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(gesture.includes('cancelGroupSearchJump145()'));
 assert.ok(gesture.includes('cancelGroupReplyJump266()'));
});
test('v266 user pressing Latest or Back to writing invalidates old reply retry',()=>{
 const latestStart=screen.indexOf('  function jumpToLatest() {');
 const latestEnd=screen.indexOf('  async function openMembers(',latestStart);
 const latest=screen.slice(latestStart,latestEnd);
 assert.ok(latest.includes('cancelGroupSearchJump145()'));
 assert.ok(latest.includes('cancelGroupReplyJump266()'));
 assert.ok(latest.includes('list.current?.scrollToEnd({ animated: true })'));
 assert.ok(screen.includes('jumpToLatest();\n    replyComposerRef183.current?.focus();'));
});
test('v266 native index failure checks an active destination BEFORE offset fallback',()=>{
 const start=screen.indexOf('onScrollToIndexFailed={info => {');
 const end=screen.indexOf('ListEmptyComponent=',start);
 const failure=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(failure.includes('const searchRetry=nextGroupSearchRetry145('));
 assert.ok(failure.includes('if(searchRetry){'));
 assert.ok(failure.includes('if(!pending||pending.scope!==photoScope124||pending.retries>=2)return;'));
 assert.equal((failure.match(/groupFailedScrollOffset266\(/g)||[]).length,2);
 assert.equal((failure.match(/list.current\?\.scrollToOffset/g)||[]).length,2);
 assert.ok(failure.indexOf('if(searchRetry){')<failure.indexOf('list.current?.scrollToOffset('));
 assert.ok(failure.includes('if(offset===null)return;'),'zero offset is allowed');
 assert.ok(!failure.includes('offset: Math.max(0, info.averageItemLength * info.index)'));
});
test('v266 pending reply timer is cancelled and checked for current identity',()=>{
 const start=screen.indexOf('  function cancelGroupReplyJump266(){');
 const end=screen.indexOf('  const activeReplyLink127=',start);
 const cancel=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(cancel.includes('pendingReplyScroll127.current=null'));
 assert.ok(cancel.includes('clearTimeout(replyRetryTimer127.current)'));
 assert.ok(cancel.includes('replyRetryTimer127.current=null'));
 assert.ok(screen.includes('if(pendingReplyScroll127.current!==pending||pending.scope!==photoScope124)return;'));
 assert.ok(screen.includes('cancelGroupReplyJump266();\n    const index=visibleMessages.findIndex('));
});
test('v266 helper and group TSX parse cleanly',()=>{
 for(const [path,code,kind] of [
  ['groupFailedScrollOffset266.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(path,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
