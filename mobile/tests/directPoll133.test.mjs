import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {reconcileDirectPoll133} from '../directPoll133.ts';
import {mergeDirectMessages} from '../directMessages.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const src=read('../directPoll133.ts');
const dm=read('../DirectChatPanel.tsx');
const at='2026-11-21T10:00:00Z';
const message=(id,extra={})=>({
  id,sender_id:'me',content:'Hello '+id,sent_at:at,...extra,
});

test('v133 unchanged empty poll keeps original state identity',()=>{
 const previous=[];
 assert.strictEqual(reconcileDirectPoll133(previous,[]),previous);
});
test('v133 identical polled messages reuse the exact React state array',()=>{
 const previous=[message('a'),message('b')];
 const incoming=previous.map(row=>({...row}));
 const next=reconcileDirectPoll133(previous,incoming);
 assert.strictEqual(next,previous);
 assert.strictEqual(next[0],previous[0]);
});
test('v133 100-message steady-state poll stays referentially stable',()=>{
 const old=Array.from({length:100},(_,i)=>message(String(i),{sent_at:new Date(Date.parse(at)+i*1000).toISOString()}));
 const response=old.map(row=>({...row}));
 let current=old;
 for(let i=0;i<6;i++)current=reconcileDirectPoll133(current,response);
 assert.strictEqual(current,old);
 assert.equal(current.length,100);
});
test('v133 same content from two distinct server IDs cannot collapse messages',()=>{
 const previous=[message('id-one',{content:'Hi'})];
 const incoming=[message('id-two',{content:'Hi'})];
 const updated=reconcileDirectPoll133(previous,incoming);
 assert.notStrictEqual(updated,previous);
 assert.deepEqual(updated.map(x=>x.id),['id-one','id-two']);
});
test('v133 a new incoming message updates list identity and chronological order',()=>{
 const prev=[message('a',{sent_at:'2026-11-21T10:00:00Z'})];
 const changed=reconcileDirectPoll133(prev,[message('b',{sent_at:'2026-11-21T10:00:02Z'})]);
 assert.notStrictEqual(changed,prev);
 assert.deepEqual(changed.map(x=>x.id),['a','b']);
});
test('v133 sender changes cannot be silently treated as the same row',()=>{
 const prev=[message('a')];
 const updated=reconcileDirectPoll133(prev,[message('a',{sender_id:'peer'})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].sender_id,'peer');
});
test('v133 edit content updates the bubble and timestamp',()=>{
 const prev=[message('a')];
 const updated=reconcileDirectPoll133(prev,[message('a',{content:'Edited',
  edited_at:'2026-11-21T10:05:00Z'})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].content,'Edited');
 assert.equal(updated[0].edited_at,'2026-11-21T10:05:00Z');
});
test('v133 actual deletion cannot reuse previous rendered bubble',()=>{
 const prev=[message('a')];
 const updated=reconcileDirectPoll133(prev,[message('a',{
  deleted_at:'2026-11-21T10:06:00Z',content:'Deleted message'})]);
 assert.notStrictEqual(updated,prev);
 assert.ok(updated[0].deleted_at);
 assert.deepEqual(updated[0].reactions,[]);
});
test('v133 read receipts update rather than retaining stale status',()=>{
 const prev=[message('a',{read_at:null})];
 const updated=reconcileDirectPoll133(prev,[message('a',{read_at:'2026-11-21T10:07:00Z'})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].read_at,'2026-11-21T10:07:00Z');
});
test('v133 unchanged read timestamp keeps state identity',()=>{
 const prev=[message('a',{read_at:'2026-11-21T10:07:00Z'})];
 assert.strictEqual(reconcileDirectPoll133(prev,[{...prev[0]}]),prev);
});
test('v133 confirmed reply target update is still visible',()=>{
 const prev=[message('a'),message('b',{reply_to_id:null})];
 const updated=reconcileDirectPoll133(prev,[message('b',{
  reply_to_id:'11111111-1111-4111-8111-111111111111'})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[1].reply_to_id,'11111111-1111-4111-8111-111111111111');
});
test('v133 missing legacy reply field retains a previously verified reply',()=>{
 const reply='11111111-1111-4111-8111-111111111111';
 const prev=[message('a',{reply_to_id:reply})];
 const updated=reconcileDirectPoll133(prev,[message('a')]);
 assert.strictEqual(updated,prev);
 assert.equal(updated[0].reply_to_id,reply);
});
test('v133 adding confirmed reaction refreshes the row',()=>{
 const prev=[message('a')];
 const updated=reconcileDirectPoll133(prev,[message('a',{
  reactions:[{emoji:'❤️',count:1,mine:true}]})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].reactions[0].emoji,'❤️');
});
test('v133 changed reaction count refreshes the UI',()=>{
 const prev=[message('a',{reactions:[{emoji:'👍',count:1,mine:false}]})];
 const updated=reconcileDirectPoll133(prev,[message('a',{
  reactions:[{emoji:'👍',count:2,mine:false}]})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].reactions[0].count,2);
});
test('v133 changed owned reaction state refreshes the UI',()=>{
 const prev=[message('a',{reactions:[{emoji:'👍',count:1,mine:false}]})];
 const updated=reconcileDirectPoll133(prev,[message('a',{
  reactions:[{emoji:'👍',count:1,mine:true}]})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].reactions[0].mine,true);
});
test('v133 equivalent fetched reaction arrays do not rerender the thread',()=>{
 const prev=[message('a',{reactions:[
   {emoji:'👍',count:2,mine:true},{emoji:'😂',count:1,mine:false}]})];
 const updated=reconcileDirectPoll133(prev,[message('a',{
  reactions:prev[0].reactions.map(r=>({...r}))})]);
 assert.strictEqual(updated,prev);
});
test('v133 omitted legacy reaction field does not erase confirmed reactions',()=>{
 const prev=[message('a',{reactions:[{emoji:'👍',count:1,mine:true}]})];
 const updated=reconcileDirectPoll133(prev,[message('a')]);
 assert.strictEqual(updated,prev);
 assert.equal(updated[0].reactions[0].mine,true);
});
test('v133 future server fields cannot be silently frozen by the optimization',()=>{
 const prev=[message('a',{new_backend_flag:'old'})];
 const updated=reconcileDirectPoll133(prev,[message('a',{new_backend_flag:'new'})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].new_backend_flag,'new');
});
test('v133 previously absent backend fields also update state',()=>{
 const prev=[message('a')];
 const updated=reconcileDirectPoll133(prev,[message('a',{new_backend_flag:123})]);
 assert.notStrictEqual(updated,prev);
 assert.equal(updated[0].new_backend_flag,123);
});
test('v133 malformed incoming rows do not overwrite accepted history',()=>{
 const prev=[message('a')];
 assert.strictEqual(reconcileDirectPoll133(prev,[{...message('a'),content:''}]),prev);
});
test('v133 polling never mutates source arrays or original message objects',()=>{
 const prev=[message('a')],response=[{...prev[0]}];
 const before=JSON.stringify([prev,response]);
 reconcileDirectPoll133(prev,response);
 assert.equal(JSON.stringify([prev,response]),before);
});
test('v133 capacity and sorting stay delegated to the established 100-DM merge',()=>{
 const prev=Array.from({length:100},(_,i)=>message(String(i),{
  sent_at:new Date(Date.parse(at)+i*1000).toISOString()}));
 const incoming=[message('next',{sent_at:'2026-11-21T11:00:00Z'})];
 const expected=mergeDirectMessages(prev,incoming);
 const updated=reconcileDirectPoll133(prev,incoming);
 assert.deepEqual(updated.map(x=>x.id),expected.map(x=>x.id));
 assert.equal(updated.length,100);
});
test('v133 poll integration still separates message history from optimistic outbox',()=>{
 assert.ok(dm.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(dm.includes('const [pendingDirect131,setPendingDirect131]=useState<DirectOutboxMessage131[]>([])'));
 assert.ok(dm.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
 assert.ok(dm.includes('setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,\'sent\',saved.id))'));
 assert.ok(dm.includes('findMessageMatches(messages,searchText)'));
 assert.ok(dm.includes('listChatInvitations78(messages)'));
});
test('v133 new helper is pure with no hidden network, identity or storage access',()=>{
 for(const forbidden of ['api(', 'fetch(', 'setInterval(', 'setTimeout(',
  'localStorage', 'SecureStore', 'senderIdFromToken', 'supabase'])
   assert.ok(!src.includes(forbidden),forbidden);
 assert.ok(src.includes('const merged=mergeDirectMessages(previous,incoming)'));
});
test('v133 module and existing DM view remain parseable by TypeScript',()=>{
 for(const [name,source,kind] of [
  ['directPoll133.ts',src,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const file=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
