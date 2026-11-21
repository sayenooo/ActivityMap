import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directVisibleIndex156,directJumpRetry156} from '../privateVirtualJump156.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const screen=read('../DirectChatPanel.tsx');
const helper=read('../privateVirtualJump156.ts');
const replayHelper159=read('../privateJumpGuard159.ts');
const row=(id,extra={})=>({id,deleted_at:null,...extra});
const rows=n=>Array.from({length:n},(_,i)=>row('id-'+i));
const scope='myaccount|friend|session';
const req=(id,extra={})=>({id,scope,viewPosition:0.3,retries:0,...extra});
const index=(collection,id)=>directVisibleIndex156(collection,id);
const retry=(r,collection=rows(100),owner=scope)=>directJumpRetry156(r,owner,collection);

test('v156 empty DM never produces an index',()=>assert.equal(index([],'x'),-1));
test('v156 first loaded target is index zero',()=>assert.equal(index(rows(100),'id-0'),0));
test('v156 last loaded target is index ninety-nine',()=>assert.equal(index(rows(100),'id-99'),99));
test('v156 absent target fails closed',()=>assert.equal(index(rows(100),'absent'),-1));
test('v156 invalid target types all fail closed',()=>{
 for(const id of [null,undefined,0,false,[],{},'','a'.repeat(129)])
  assert.equal(index(rows(10),id),-1,String(id));
});
test('v156 local optimistic IDs are not scroll targets',()=>{
 assert.equal(index([row('local-direct-3')],'local-direct-3'),-1);
});
test('v156 tombstoned row cannot become the target',()=>{
 assert.equal(index([row('a',{deleted_at:'2026-11-21'})],'a'),-1);
});
test('v156 first undeleted duplicate is the navigable target',()=>{
 assert.equal(index([row('a',{deleted_at:'date'}),row('a'),row('a')],'a'),1);
});
test('v156 malformed source rows are skipped safely',()=>{
 assert.equal(index([null,undefined,{},row('ok')],'ok'),3);
});
test('v156 invalid collections fail closed',()=>{
 for(const collection of [null,undefined,{},'invalid'])
  assert.equal(index(collection,'a'),-1);
});
test('v156 exact 200 row security limit stays navigable',()=>assert.equal(index(rows(200),'id-199'),199));
test('v156 201 rows exceed navigation limit',()=>assert.equal(index(rows(201),'id-199'),-1));
test('v156 fingerprint lookup does not mutate input',()=>{
 const collection=rows(3),old=JSON.stringify(collection);
 assert.equal(index(collection,'id-2'),2);
 assert.equal(JSON.stringify(collection),old);
});
test('v156 first failed index jump retries same loaded target',()=>{
 assert.deepEqual(retry(req('id-96')),{index:96,next:req('id-96',{retries:1})});
});
test('v156 second retry allowed, third automatically blocked',()=>{
 const a=retry(req('id-96'));
 const b=retry(a.next);
 assert.equal(b.next.retries,2);
 assert.equal(retry(b.next),null);
});
test('v156 no pending request never scrolls',()=>assert.equal(retry(null),null));
test('v156 different peer cannot hijack a pending jump',()=>{
 assert.equal(retry(req('id-2',{scope:'myaccount|other|session'})),null);
});
test('v156 different token cannot hijack a pending jump',()=>{
 assert.equal(retry(req('id-2',{scope:'myaccount|friend|other'})),null);
});
test('v156 different account cannot hijack a pending jump',()=>{
 assert.equal(retry(req('id-2',{scope:'other|friend|session'})),null);
});
test('v156 deleted target cannot be retried',()=>{
 assert.equal(retry(req('a'),[row('a',{deleted_at:'yesterday'})]),null);
});
test('v156 a removed target cannot be silently changed to a neighbor',()=>{
 assert.equal(retry(req('id-20'),rows(5)),null);
});
test('v156 broken retry counts fail closed',()=>{
 for(const retries of [-1,1.5,NaN,Infinity])assert.equal(retry(req('id-1',{retries})),null);
});
test('v156 broken list view positions fail closed',()=>{
 for(const viewPosition of [-1,1.1,NaN,Infinity,null,undefined,'0.3'])
  assert.equal(retry(req('id-1',{viewPosition})),null);
});
test('v156 zero and one view positions remain valid',()=>{
 for(const viewPosition of [0,1])
  assert.equal(retry(req('id-1',{viewPosition})).next.viewPosition,viewPosition);
});
test('v156 maximum retries cap cannot be bypassed',()=>{
 assert.equal(retry(req('id-1',{retries:2})),null);
});
test('v156 retry metadata is immutable',()=>{
 const request=req('id-5'),copy={...request};
 const result=retry(request);
 assert.deepEqual(request,copy);
 assert.notStrictEqual(request,result.next);
});
test('v156 list only virtualizes authenticated confirmed messages',()=>{
 for(const fragment of ['<FlatList<DirectMessage> ref={scroll}','data={messages} keyExtractor={message=>message.id}',
  'renderItem={({item:message,index})=>{','ListFooterComponent={<','optimisticVisible131.map(message=>'])
  assert.ok(screen.includes(fragment),fragment);
});
test('v157 FlatList empty component respects React Native optional element type',()=>{
 const start=screen.indexOf('ListEmptyComponent={');
 const end=screen.indexOf('renderItem={({item:message,index})=>{',start);
 assert.ok(start>=0&&end>start);
 const empty=screen.slice(start,end);
 assert.ok(empty.includes('messages.length===0&&!loading&&pendingDirect131.length===0'));
 assert.ok(empty.includes('<View style={styles.emptyChat85}>'));
 assert.ok(empty.includes('</View>:undefined}'));
 assert.ok(!empty.includes('</View>:null}'));
});
test('v156 list bounds initial work and cell window',()=>{
 for(const flag of ['initialNumToRender={16}','maxToRenderPerBatch={12}','windowSize={7}'])
  assert.ok(screen.includes(flag),flag);
});
test('v156 Reply, days, invitation browse and search remain navigable',()=>{
 for(const snippet of ['jumpToVerifiedDirect156(messageId,0.3);','scrollToPrivateReply127(dayId);',
  'jumpToVerifiedDirect156(next.id,0.3);',
  'jumpToVerifiedDirect156(unreadInvitationId77,0.3);',
  'jumpToVerifiedDirect156(selected.id,0.3);'])
  assert.ok(screen.includes(snippet),snippet);
});
test('v156 search and manual history mode preserve reader position',()=>{
 assert.ok(screen.includes('followLatest.current=false;setAtBottom(false);'));
 assert.ok(screen.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false})'));
});
test('v156 failed offscreen index jump is bounded and scope-checked',()=>{
 assert.ok(screen.includes('onScrollToIndexFailed={info=>{'));
 assert.ok(screen.includes('const committed=committedHistory159.current;'));
 assert.ok(screen.includes('pendingVirtualJump156.current,committed.scope,committed.rows'));
 // v159 moved the stale callback identity check to its dedicated pure guard.
 assert.ok(screen.includes('const fresh=privateVirtualReplayIndex159('));
 assert.ok(screen.includes('expected,pendingVirtualJump156.current,'));
 assert.ok(replayHelper159.includes('active!==expected'));
 assert.ok(replayHelper159.includes('followingLatest!==false'));
});
test('v156 manual dragging cancels queued jump retries',()=>{
 const start=screen.indexOf('onScrollBeginDrag={()=>{');
 const end=screen.indexOf('onScrollToIndexFailed={info=>{',start);
 assert.ok(start>=0&&end>start);
 assert.ok(screen.slice(start,end).includes('pendingVirtualJump156.current=null;'));
});
test('v156 switching scope cleans up timers and pending jump references',()=>{
 assert.ok(screen.includes('},[directScope156]);'));
 assert.ok(screen.includes('if(virtualJumpTimer156.current)clearTimeout(virtualJumpTimer156.current)'));
 assert.ok(screen.includes('pendingVirtualJump156.current=null;'));
});
test('v156 dates, Reply and previews still use authentic display chrome',()=>{
 for(const fragment of ['const rowChrome132=messageChrome132[index];',
  'const replyPlan127=rowChrome132?.replyPlan??null;',
  'const invitation72=rowChrome132?.invitation??null;'])
  assert.ok(screen.includes(fragment),fragment);
});
test('v156 existing sending and reaction handlers are preserved',()=>{
 assert.ok(screen.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(screen.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
 assert.ok(screen.includes('reactToDirectMessage(message,reaction.emoji)'));
});
test('v156 pure navigation cannot send, fetch or persist messages',()=>{
 for(const forbidden of ['api(', 'fetch(', 'SecureStore','AsyncStorage','setInterval('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v156 helper and screen parse as TS/TSX',()=>{
 for(const [name,code,kind] of [
  ['privateVirtualJump156.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX]
 ]){
  const file=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
