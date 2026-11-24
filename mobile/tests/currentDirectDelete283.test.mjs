import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentDirectDelete283} from '../currentDirectDelete283.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../currentDirectDelete283.ts');
const screen=read('../DirectChatPanel.tsx');
const scope='account|peer|token';
const msg=(id='m1',extra={})=>({
  id,sender_id:'account',sent_at:'2026-11-23T11:10:00Z',
  content:'Hello',deleted_at:null,...extra,
});
const ticket=(message=msg(),generation=7,owner=scope)=>({
  scope:owner,generation,message,
});
const check=(t=ticket(),rows=[msg()],rendered=scope,generation=7,
  foreground=true,user='account',busy=false)=>currentDirectDelete283(
  t,{scope:rendered,rows},rendered,generation,foreground,user,busy);

test('v283 current own message and same native Alert generation permit delete',()=>{
 const selected=msg(),live=msg();
 assert.strictEqual(check(ticket(selected),[live]),live);
});
test('v283 edited text may still be deleted after a current-history recheck',()=>{
 const current=msg('m1',{content:'edited'});
 assert.strictEqual(check(ticket(msg()),[current]),current);
});
test('v283 old Alert after switching peer cannot delete',()=>{
 assert.equal(check(ticket(),[msg()],'account|other|token'),null);
});
test('v283 old Alert after switching account cannot delete',()=>{
 assert.equal(check(ticket(),[msg()],'other|peer|token'),null);
});
test('v283 old Alert after token refresh cannot delete',()=>{
 assert.equal(check(ticket(),[msg()],'account|peer|renewed'),null);
});
test('v283 A to B to A requires same generation, not just identical scope',()=>{
 assert.equal(check(ticket(msg(),7),[msg()],scope,9),null);
});
test('v283 missing session generation never authorizes destructive confirmation',()=>{
 for(const generation of [0,-1,1.5,NaN,Infinity,'7',null])
  assert.equal(check(ticket(msg(),generation),[msg()],scope,7),null);
 assert.equal(currentDirectDelete283({...ticket(),generation:undefined},
  {scope,rows:[msg()]},scope,7,true,'account',false),null);
});
test('v283 mismatched current generation never authorizes confirmation',()=>{
 for(const generation of [0,8,1.5,NaN,Infinity,'7',null])
  assert.equal(check(ticket(),[msg()],scope,generation),null);
 assert.equal(currentDirectDelete283(ticket(),{scope,rows:[msg()]},
  scope,undefined,true,'account',false),null);
});
test('v283 backgrounded or malformed foreground cannot delete',()=>{
 for(const foreground of [false,0,1,'true',null,{},[]])
  assert.equal(check(ticket(),[msg()],scope,7,foreground),null);
 assert.equal(currentDirectDelete283(ticket(),{scope,rows:[msg()]},
  scope,7,undefined,'account',false),null);
});
test('v283 another account can never delete sender own message via stale popup',()=>{
 assert.equal(check(ticket(),[msg()],scope,7,true,'other'),null);
});
test('v283 a peer message is not deletable as your own',()=>{
 const peer=msg('m1',{sender_id:'peer'});
 assert.equal(check(ticket(peer),[peer]),null);
});
test('v283 newer Edit or another delete busy state disables old Alert',()=>{
 for(const busy of [true,1,'false',null,{},[]])
  assert.equal(check(ticket(),[msg()],scope,7,true,'account',busy),null);
 assert.equal(currentDirectDelete283(ticket(),{scope,rows:[msg()]},
  scope,7,true,'account',undefined),null);
});
test('v283 deleted message fails even when original Alert kept plaintext',()=>{
 assert.equal(check(ticket(),[msg('m1',{deleted_at:'2026-11-23T11:12:00Z'})]),null);
});
test('v283 evicted message fails without fetching new history',()=>{
 assert.equal(check(ticket(),[]),null);
 assert.equal(check(ticket(),[msg('other')]),null);
});
test('v283 server-side ID reuse with changed author or time fails',()=>{
 assert.equal(check(ticket(),[msg('m1',{sender_id:'other'})]),null);
 assert.equal(check(ticket(),[msg('m1',{sent_at:'2026-11-23T12:12:00Z'})]),null);
});
test('v283 optimistic/local message cannot be deleted from old context menu',()=>{
 const local=msg('local-1');
 assert.equal(check(ticket(local),[local]),null);
});
test('v283 duplicate loaded ID is ambiguous and fails closed',()=>{
 assert.equal(check(ticket(),[msg(),msg()]),null);
});
test('v283 invalid ticket and committed history fail closed',()=>{
 const history={scope,rows:[msg()]};
 for(const bad of [null,undefined,{},false,[],5,'ticket'])
  assert.equal(currentDirectDelete283(bad,history,scope,7,true,'account',false),null);
 for(const bad of [null,undefined,{},false,[],5])
  assert.equal(currentDirectDelete283(ticket(),bad,scope,7,true,'account',false),null);
});
test('v283 mismatched committed history scope fails, even when rendered scope matches',()=>{
 assert.equal(currentDirectDelete283(ticket(),{scope:'other',rows:[msg()]},
  scope,7,true,'account',false),null);
});
test('v283 helper has no side effects, network or persistence',()=>{
 for(const bad of ['api(', 'fetch(', 'Alert.', 'setMessages(', 'setMutating(',
  'SecureStore', 'AsyncStorage', 'console.', 'Clipboard.'])
  assert.ok(!helper.includes(bad),bad);
});
test('v283 alert checks same ticket before dialog AND immediately before DELETE',()=>{
 const start=screen.indexOf('function deleteOwnMessage(message:DirectMessage)');
 const end=screen.indexOf('  // v161: keep the native FlatList',start);
 assert.ok(start>0&&end>start);
 const code=screen.slice(start,end);
 assert.ok(code.includes('const ticket283:DirectDeleteTicket283<DirectMessage>='));
 assert.equal((code.match(/currentDirectDelete283\(/g)||[]).length,2);
 assert.ok(code.indexOf('const currentRow283=currentDirectDelete283(')<
  code.indexOf("deleteLock283.current=ticket283;"));
 assert.ok(code.indexOf("deleteLock283.current=ticket283;")<
  code.indexOf("void api<DirectMessage>("));
 assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(code.includes('instance.current,isForeground,userId,latestMutating283.current'));
});
test('v283 old confirmation cannot close another menu or reinsert evicted history',()=>{
 const start=screen.indexOf('function deleteOwnMessage(message:DirectMessage)');
 const end=screen.indexOf('  // v161: keep the native FlatList',start);
 const code=screen.slice(start,end);
 assert.ok(code.includes('saved.id!==currentRow283.id||'));
 assert.ok(code.includes('saved.sender_id!==currentRow283.sender_id||'));
 assert.ok(code.includes('saved.sent_at!==currentRow283.sent_at'));
 assert.ok(code.includes('before.some(row=>'));
 assert.ok(code.includes('row.sent_at===currentRow283.sent_at&&!row.deleted_at'));
 assert.ok(code.includes('setSelectedMessage(selected=>'));
 assert.ok(code.includes('selected?.id===currentRow283.id?null:selected'));
 assert.ok(code.includes('setEditingMessage(edit=>'));
});
test('v283 A to B to A and background transitions release old synchronous lock',()=>{
 assert.ok(screen.includes('const deleteLock283=useRef<DirectDeleteTicket283<DirectMessage>|null>(null);'));
 assert.ok(screen.includes('if(deleteLock283.current&&'));
 assert.ok(screen.includes('(deleteLock283.current.scope!==directScope156||!isForeground)'));
 assert.ok(screen.includes('deleteLock283.current=null;'));
 assert.ok(screen.includes('latestMutating283.current=false;'));
 assert.ok(screen.includes('setMutating(false);'));
});
test('v283 old Alert cannot ignore Edit started after it opened',()=>{
 assert.ok(screen.includes('const latestMutating283=useRef(mutating);'));
 assert.ok(screen.includes('React.useLayoutEffect(()=>{latestMutating283.current=mutating;},[mutating]);'));
 assert.ok(screen.includes('latestMutating283.current=true;'));
 assert.ok(screen.includes('instance.current,isForeground,userId,latestMutating283.current'));
});
test('v283 background commit immediately revokes history used by old native Alerts',()=>{
 assert.ok(screen.includes('rows:canShowPrivateView276(renderScope276,directScope156,'));
 assert.ok(screen.includes('!!token&&!!userId&&!!peerId)&&isForeground?messages:[],'));
 assert.ok(screen.includes('},[directScope156,renderScope276,messages,token,userId,peerId,isForeground]);'));
});

test('v283 helper, existing Direct TSX parse without syntax errors',()=>{
 for(const [name,source,kind] of [
  ['currentDirectDelete283.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
