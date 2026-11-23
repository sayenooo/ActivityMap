import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSearchRetry145} from '../chatSearchJump145.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../chatSearchJump145.ts');
const group=read('../ChatScreen.tsx');
const scope='event|user|session';
const rows=[{id:'first'},{id:'second'},{id:'third'}];
const pending=(id='second',retries=0)=>({id,scope,retries});
const next=(request=pending(),active='second',open=true,items=rows,s=scope)=>
  nextGroupSearchRetry145(request,s,active,open,items);

test('v145 first failed group search jump proposes an exact loaded target',()=>{
 assert.deepEqual(next(),{pending:pending('second',1),index:1});
});
test('v145 second failure can retry one last time',()=>{
 assert.deepEqual(next(pending('second',1)),{pending:pending('second',2),index:1});
});
test('v145 third and later failures stop retrying',()=>{
 assert.equal(next(pending('second',2)),null);
 assert.equal(next(pending('second',100)),null);
});
test('v145 no search selection never retries',()=>{
 assert.equal(next(pending(),null),null);
 assert.equal(next(pending(),'third'),null);
});
test('v145 closing search or clearing pending cancels work',()=>{
 assert.equal(next(pending(),'second',false),null);
 assert.equal(next(null),null);
});
test('v145 account, group or token scope change invalidates the jump',()=>{
 assert.equal(next(pending(),'second',true,rows,'other|user|session'),null);
 assert.equal(next(pending(),'second',true,rows,''),null);
 assert.equal(next(pending(),'second',true,rows,null),null);
});
test('v145 deleted messages cannot be chosen as retry destinations',()=>{
 assert.equal(next(pending(),'second',true,[{id:'second',deleted_at:'now'}]),null);
});
test('v145 never targets an optimistic outbox message',()=>{
 assert.equal(next(pending('local-outbox'),'local-outbox',true,[{id:'local-outbox'}]),null);
});
test('v145 unloaded messages cannot be invented',()=>{
 assert.equal(next(pending(),'second',true,[{id:'first'}]),null);
 assert.equal(next(pending(),'second',true,[]),null);
});
test('v145 target position follows a bounded, reordered server snapshot',()=>{
 assert.equal(next(pending(),'second',true,[{id:'third'},{id:'first'},{id:'second'}]).index,2);
});
test('v145 malformed negative, fractional and unsafe retries fail closed',()=>{
 for(const count of [-1,1.5,NaN,Infinity,'1',null,2**53])
  assert.equal(next(pending('second',count)),null,String(count));
});
test('v145 rejects missing, empty, or overly long message identifiers',()=>{
 for(const id of ['',null,undefined,42,'x'.repeat(129)])
  assert.equal(nextGroupSearchRetry145({id,scope,retries:0},scope,id,true,rows),null,String(id));
});
test('v145 never scans an unbounded history',()=>{
 assert.equal(next(pending(),'second',true,
   Array.from({length:501},(_,i)=>({id:i===250?'second':'id'+i}))),null);
 assert.equal(next(pending(),'second',true,
   Array.from({length:500},(_,i)=>({id:i===250?'second':'id'+i}))).index,250);
});
test('v145 malformed history payload is not an implicit destination',()=>{
 for(const value of [undefined,null,{},'not an array',true])
   assert.equal(nextGroupSearchRetry145(pending(),scope,'second',true,value),null);
});
test('v145 helper never mutates the pending request or loaded messages',()=>{
 const request=pending(), items=rows.map(row=>({...row}));
 const before=JSON.stringify({request,items});
 next(request,'second',true,items);
 assert.equal(JSON.stringify({request,items}),before);
});
test('v145 grouping still uses a virtualized FlatList, not a full-rendered ScrollView',()=>{
 assert.ok(group.includes('<FlatList<ChatViewMessage>'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('keyExtractor={item => item.id}'));
});
test('v145 search effect installs an exact in-scope target and clears stale retries',()=>{
 assert.ok(group.includes('pendingSearchScroll145.current={id:activeMatchId,scope:photoScope124,retries:0};'));
 assert.ok(group.includes('pendingSearchScroll145.current=null;'));
 assert.ok(group.includes('if(searchRetryTimer145.current)clearTimeout(searchRetryTimer145.current);'));
 assert.ok(group.includes('if (!searchOpen || !activeMatchId) return;'));
});
test('v145 failed native index lookup checks the bounded retry before v127 reply',()=>{
 const marker=group.indexOf('onScrollToIndexFailed={info => {');
 const block=group.slice(marker,group.indexOf('ListEmptyComponent=',marker));
 assert.ok(marker>=0);
 assert.ok(block.includes('nextGroupSearchRetry145('));
 assert.ok(block.includes('if(pendingSearchScroll145.current!==expected)return;'));
 assert.ok(block.includes('latestSearchRows145.current.findIndex('));
 assert.ok(block.includes('viewPosition:0.45'));
 assert.ok(block.indexOf('nextGroupSearchRetry145(')<block.indexOf('const pending=pendingReplyScroll127.current;'));
 assert.ok(block.includes('pending.scope!==photoScope124'));
});
test('v145 real user scroll, Reply, pinned and Latest override pending search retry',()=>{
 assert.ok(group.includes('onScrollBeginDrag={()=>{\n        cancelGroupSearchJump145();'));
 assert.ok(group.includes('cancelGroupReplyJump266();'));
 assert.ok(group.includes('function scrollToReplyRow127(id:string){'));
 assert.ok(group.includes('function jumpToLatest() {\n    setComposerReturn265(null);\n    cancelGroupSearchJump145();'));
 assert.ok(group.includes('if(!pinnedMessage)return;\n          cancelGroupSearchJump145();'));
 assert.ok(group.includes('searchRetryTimer145.current=null;'));
});
test('v145 reply, day, read position and latest behavior remain installed',()=>{
 assert.ok(group.includes('pendingReplyScroll127.current={id,scope:photoScope124,retries:0};'));
 assert.ok(group.includes('setReplyJourney127({sourceId:link.sourceId,targetId:link.targetId})'));
 assert.ok(group.includes('if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });'));
 assert.ok(group.includes('const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 90;'));
 assert.ok(group.includes('loadedDayChoices141(visibleMessages,groupChrome136)'));
 assert.ok(group.includes('countNewIncoming137(previous.rows,messages,userId,!nearBottom.current)'));
});
test('v145 neither helper nor retry path performs network, read, storage or send side effects',()=>{
 for(const banned of ['api(', 'fetch(', 'SecureStore', 'AsyncStorage', 'onSend(', 'onRead(', 'Keyboard.'])
   assert.ok(!helper.includes(banned),banned);
});
test('v145 helper and modified chat component parse as valid TypeScript and TSX',()=>{
 for(const [name,source,kind] of [
  ['chatSearchJump145.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
