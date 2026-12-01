import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {privateVirtualReplayIndex159} from '../privateJumpGuard159.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const screen=read('../DirectChatPanel.tsx');
const helper=read('../privateJumpGuard159.ts');
const scope='user|peer|session';
const rows=n=>Array.from({length:n},(_,i)=>({id:'m-'+i,deleted_at:null}));
const expected=(id,extra={})=>({id,scope,retries:1,viewPosition:0.3,...extra});
const replay=(req,active,history=rows(100),now=scope,following=false)=>
  privateVirtualReplayIndex159(req,active,now,history,following);

test('v159 first retry targets exact loaded index zero',()=>{
 const r=expected('m-0');assert.equal(replay(r,r),0);
});
test('v159 first retry targets last loaded message index',()=>{
 const r=expected('m-99');assert.equal(replay(r,r),99);
});
test('v159 second retry remains permitted for verified message',()=>{
 const r=expected('m-42',{retries:2});assert.equal(replay(r,r),42);
});
test('v159 an unverified zero-retry callback is discarded',()=>{
 const r=expected('m-3',{retries:0});assert.equal(replay(r,r),null);
});
test('v159 third and later retries never proceed',()=>{
 for(const retries of [3,4,999]){
  const r=expected('m-3',{retries});assert.equal(replay(r,r),null);
 }
});
test('v159 absent request cannot replay',()=>{
 assert.equal(replay(null,null),null);
});
test('v159 cancelled active request cannot replay',()=>{
 assert.equal(replay(expected('m-2'),null),null);
});
test('v159 latest shortcut always wins against an old retry',()=>{
 const r=expected('m-2');assert.equal(replay(r,r,rows(100),scope,true),null);
});
test('v159 nonboolean follow flag cannot enable a stale retry',()=>{
 const r=expected('m-2');
 // Calling the helper directly preserves explicit undefined; wrapper defaults do not.
 for(const value of [undefined,null,0,1,'false',{},[]])
  assert.equal(privateVirtualReplayIndex159(r,r,scope,rows(100),value),null);
});
test('v159 subsequent Reply jump invalidates an earlier retry',()=>{
 const old=expected('m-2'),newer=expected('m-80');
 assert.equal(replay(old,newer),null);
});
test('v159 even a new object with same fields is superseded',()=>{
 const old=expected('m-2'),newer={...old};
 assert.equal(replay(old,newer),null);
});
test('v159 current peer mismatch rejects old chat timer',()=>{
 const r=expected('m-2');assert.equal(replay(r,r,rows(100),'user|other|session'),null);
});
test('v159 current user mismatch rejects old account timer',()=>{
 const r=expected('m-2');assert.equal(replay(r,r,rows(100),'other|peer|session'),null);
});
test('v159 current token mismatch rejects old session timer',()=>{
 const r=expected('m-2');assert.equal(replay(r,r,rows(100),'user|peer|renewed'),null);
});
test('v159 missing message after poll cannot scroll to previous index',()=>{
 const r=expected('m-80');assert.equal(replay(r,r,rows(30)),null);
});
test('v159 deleted target after poll cannot scroll to tombstone',()=>{
 const history=rows(100);history[80]={id:'m-80',deleted_at:'2026-11-21'};
 const r=expected('m-80');assert.equal(replay(r,r,history),null);
});
test('v159 reordered live history resolves current ID index',()=>{
 const history=rows(100);
 const removed=history.splice(12,1)[0];history.unshift(removed);
 const r=expected('m-12');assert.equal(replay(r,r,history),0);
});
test('v159 prepended history resolves new verified target index',()=>{
 const history=[{id:'extra',deleted_at:null},...rows(100)];
 const r=expected('m-20');assert.equal(replay(r,r,history),21);
});
test('v159 overly large unverified history fails safely',()=>{
 const r=expected('m-20');assert.equal(replay(r,r,rows(201)),null);
});
test('v159 malformed history fails instead of throwing',()=>{
 const r=expected('m-20');
 // Do not let replay() replace an explicitly invalid history with test rows.
 for(const history of [null,undefined,{},'corrupt'])
  assert.equal(privateVirtualReplayIndex159(r,r,scope,history,false),null);
});
test('v159 optimistic locally fabricated target fails closed',()=>{
 const r=expected('local-11');
 assert.equal(replay(r,r,[{id:'local-11',deleted_at:null}]),null);
});
test('v159 invalid view positions fail closed',()=>{
 for(const viewPosition of [NaN,Infinity,-1,1.01,'0.3',null,undefined]){
  const r=expected('m-20',{viewPosition});
  assert.equal(replay(r,r),null,String(viewPosition));
 }
});
test('v159 valid edge view positions remain supported',()=>{
 for(const viewPosition of [0,1]){
  const r=expected('m-20',{viewPosition});assert.equal(replay(r,r),20);
 }
});
test('v159 malformed retry metadata fails closed',()=>{
 for(const retries of [-1,1.3,NaN,Infinity,'1',null]){
  const r=expected('m-20',{retries});assert.equal(replay(r,r),null);
 }
});
test('v159 immutable guard leaves pending metadata and history intact',()=>{
 const r=expected('m-30'),history=rows(100);
 const snapshot=JSON.stringify({r,history});
 assert.equal(replay(r,r,history),30);
 assert.equal(JSON.stringify({r,history}),snapshot);
});
test('v159 committed history ref is updated after React commit',()=>{
 assert.ok(screen.includes("committedHistory159.current={scope:directScope156,rows:messages};"));
 assert.ok(screen.includes('},[messages,directScope156]);'));
 assert.ok(screen.includes('const committedNow=committedHistory159.current;'));
});
test('v159 delayed timeout validates fresh row and latest before scrolling',()=>{
 assert.ok(screen.includes('const fresh=privateVirtualReplayIndex159('));
 assert.ok(screen.includes('committedNow.scope,committedNow.rows,followLatest.current'));
 assert.ok(screen.includes('if(fresh!==null&&isForeground&&latestDirectScope167.current===directScope156)'));
 assert.ok(!screen.includes('const fresh=directVisibleIndex156(messages,expected.id);'));
});
test('v159 explicit Latest cancels older jump before scrolling down',()=>{
 const start=screen.indexOf('accessibilityLabel="Jump to latest private message"');
 const end=screen.indexOf('scroll.current?.scrollToEnd({animated:true});',start);
 assert.ok(start>=0&&end>start);
 const code=screen.slice(start,end);
 assert.ok(code.includes('cancelPendingVirtualJump159();'));
 assert.ok(code.indexOf('cancelPendingVirtualJump159();')<
   code.indexOf('followLatest.current=true;setAtBottom(true);setNewIncoming137(0);'));
});
test('v159 sending a new message cancels the old Reply jump first',()=>{
 const start=screen.indexOf('async function send(){');
 const end=screen.indexOf('setPendingDirect131(rows=>[...rows,optimistic131]',start);
 assert.ok(start>=0&&end>start);
 const code=screen.slice(start,end);
 assert.ok(code.includes('cancelPendingVirtualJump159();'));
 assert.ok(code.includes('followLatest.current=true;setAtBottom(true);setNewIncoming137(0);'));
});
test('v159 manual drag keeps precedence over a queued retry',()=>{
 const start=screen.indexOf('onScrollBeginDrag={()=>{');
 const end=screen.indexOf('onScrollToIndexFailed={info=>{',start);
 assert.ok(start>=0&&end>start);
 assert.ok(screen.slice(start,end).includes('pendingVirtualJump156.current=null;'));
});
test('v159 account scope cleanup removes committed snapshot and timer',()=>{
 assert.ok(screen.includes("committedHistory159.current={scope:'',rows:[]};"));
 assert.ok(screen.includes('cancelPendingVirtualJump159();'));
 assert.ok(screen.includes('},[directScope156]);'));
});
test('v159 current failure callback also checks committed scope and latest',()=>{
 assert.ok(screen.includes('const committed=committedHistory159.current;'));
 assert.ok(screen.includes('committed.scope!==directScope156||followLatest.current)return;'));
 assert.ok(screen.includes('pendingVirtualJump156.current,committed.scope,committed.rows'));
});
test('v159 still uses bounded v156 retry helper rather than a new interval',()=>{
 assert.ok(screen.includes('directJumpRetry156('));
 assert.ok(screen.includes('onScrollToIndexFailed={info=>{'));
 assert.ok(screen.includes('},120);'));
});
test('v159 remains in same authenticated chat and never fetches history',()=>{
 for(const forbidden of ['api(', 'fetch(', 'AsyncStorage','SecureStore','setInterval(', 'setTimeout('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v159 list still virtualizes confirmed messages; optimistic footer persists',()=>{
 for(const fragment of ['<FlatList<DirectMessage> ref={scroll}',
  'data={messages} keyExtractor={message=>message.id}','renderItem={renderDirectMessage161}',
  'ListFooterComponent={<','optimisticVisible131.map(message=>'])
  assert.ok(screen.includes(fragment),fragment);
});
test('v159 the pure helper and screen parse as valid TypeScript',()=>{
 for(const [name,text,kind] of [
  ['privateJumpGuard159.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX]
 ]){
  const file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
