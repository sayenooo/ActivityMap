import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentDirectMenuAction284} from '../currentDirectMenuAction284.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../currentDirectMenuAction284.ts');
const panel=read('../DirectChatPanel.tsx');
const scope='a|friend|token';
const msg=(id='m1',extra={})=>({
  id,sender_id:'a',sent_at:'2026-11-23T11:00:00Z',
  content:'Old message',deleted_at:null,...extra,
});
const ticket=(id='m1',generation=7)=>({scope,generation,messageId:id});
const resolve=(message,rows,renderedTicket=ticket(),committedTicket=renderedTicket,
  currentScope=scope,generation=7,foreground=true)=>currentDirectMenuAction284(
  message,{scope:currentScope,rows},currentScope,renderedTicket,committedTicket,
  generation,foreground);

test('v284 a committed live selection permits the exact current row',()=>{
 const original=msg(),canonical=msg();
 assert.strictEqual(resolve(original,[canonical]),canonical);
});
test('v284 copy and forward use the updated text instead of old captured text',()=>{
 const stale=msg(),edited=msg('m1',{content:'Edited by sender'});
 assert.equal(resolve(stale,[edited])?.content,'Edited by sender');
});
test('v284 a concurrent reaction update remains visible to the current menu',()=>{
 const stale=msg(),canonical=msg('m1',{reactions:[{emoji:'❤️',count:1,mine:false}]});
 assert.strictEqual(resolve(stale,[canonical]),canonical);
});
test('v284 deleted or evicted server rows invalidate a stale native press',()=>{
 assert.equal(resolve(msg(),[msg('m1',{deleted_at:'2026-11-23T11:10:00Z'})]),null);
 assert.equal(resolve(msg(),[]),null);
 assert.equal(resolve(msg(),[msg('m2')]),null);
});
test('v284 a second long press invalidates the older Copy/Forward callback',()=>{
 const original=ticket();
 const newer=ticket();
 assert.notStrictEqual(newer,original);
 assert.equal(resolve(msg(),[msg()],original,newer),null);
});
test('v284 a different selected message cannot reuse an old menu ticket',()=>{
 const old=ticket('m2');
 assert.equal(resolve(msg('m1'),[msg('m1')],old,old),null);
});
test('v284 a peer, token or account switch invalidates the menu ticket',()=>{
 const old=ticket();
 for(const scopeValue of ['b|friend|token','a|friend2|token','a|friend|token2'])
  assert.equal(currentDirectMenuAction284(msg(),{scope:scopeValue,rows:[msg()]},
    scopeValue,old,old,7,true),null);
});
test('v284 A→B→A cannot reuse a native menu with an old generation',()=>{
 const old=ticket('m1',7);
 assert.equal(resolve(msg(),[msg()],old,old,scope,9),null);
});
test('v284 missing or malformed generations are refused',()=>{
 for(const value of [0,-1,1.5,NaN,Infinity,'7',null]){
  const t=ticket('m1',value);
  assert.equal(resolve(msg(),[msg()],t,t),null);
 }
 const missing={scope,generation:undefined,messageId:'m1'};
 assert.equal(currentDirectMenuAction284(msg(),{scope,rows:[msg()]},
  scope,missing,missing,7,true),null);
});
test('v284 a false or malformed foreground state cannot forward copied text',()=>{
 for(const flag of [false,0,1,'true',null,{},[]]){
  const t=ticket();
  assert.equal(resolve(msg(),[msg()],t,t,scope,7,flag),null);
 }
 const t=ticket();
 assert.equal(currentDirectMenuAction284(msg(),{scope,rows:[msg()]},
  scope,t,t,7,undefined),null);
});
test('v284 sender or send timestamp reused under the same ID fails closed',()=>{
 assert.equal(resolve(msg(),[msg('m1',{sender_id:'intruder'})]),null);
 assert.equal(resolve(msg(),[msg('m1',{sent_at:'2026-11-23T12:00:00Z'})]),null);
});
test('v284 optimistic pending messages cannot be copied via stale menu',()=>{
 const local=msg('local-direct-42');
 assert.equal(resolve(local,[local],ticket(local.id),ticket(local.id)),null);
});
test('v284 missing menu tickets never grant actions',()=>{
 assert.equal(resolve(msg(),[msg()],null,null),null);
 assert.equal(currentDirectMenuAction284(msg(),{scope,rows:[msg()]},
  scope,undefined,undefined,7,true),null);
});
test('v284 invalid committed history always fails closed',()=>{
 const selected=msg(),old=ticket();
 for(const history of [null,undefined,{},[],false])
  assert.equal(currentDirectMenuAction284(selected,history,scope,old,old,7,true),null);
});
test('v284 same text and ID in uncommitted snapshot cannot authorize action',()=>{
 const old=ticket();
 assert.equal(currentDirectMenuAction284(msg(),
  {scope:'a|friend|new',rows:[msg()]},scope,old,old,7,true),null);
});
test('v284 helper has no clipboard, sharing, network or storage effects',()=>{
 for(const bad of ['Clipboard.', 'onForwardText(', 'api(', 'fetch(',
  'setSelectedMessage(', 'AsyncStorage','SecureStore','console.'])
  assert.ok(!helper.includes(bad),bad);
});
test('v284 Direct commits selected menu ticket only for the visible peer',()=>{
 assert.ok(panel.includes('const [menuTicket284,setMenuTicket284]=useState<DirectMenuTicket284|null>(null);'));
 assert.ok(panel.includes('const committedMenuTicket284=useRef<DirectMenuTicket284|null>(null);'));
 assert.ok(panel.includes('selectedMessageSnapshot281&&messageScope180===directScope156&&'));
 assert.ok(panel.includes('renderScope276===directScope156&&isForeground'));
 assert.ok(panel.includes('return()=>{committedMenuTicket284.current=null;};'));
 assert.ok(panel.includes('generation:instance.current,messageId:message.id,'));
});
test('v284 the current menu and exact loaded row are checked before Copy, Save, Forward',()=>{
 const start=panel.indexOf('function resolveDirectMenuAction284(');
 const end=panel.indexOf('function beginDirectReply(',start);
 assert.ok(start>0&&end>start);
 const code=panel.slice(start,end);
 assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(code.includes('currentDirectMenuAction284('));
 assert.equal((code.match(/resolveDirectMenuAction284\(message\)/g)||[]).length,3);
 assert.ok(code.includes('Clipboard.setStringAsync(currentRow284.content,'));
 assert.ok(code.includes('onForwardText(currentRow284.content);'));
 assert.ok(code.includes('{peer_id:peerId,message_id:currentRow284.id}'));
 assert.ok(!code.includes('Clipboard.setStringAsync(message.content,'));
});
test('v284 asynchronous Copy and Save cannot close a newer selected message',()=>{
 const start=panel.indexOf('async function saveDirectText(');
 const end=panel.indexOf('function beginDirectReply(',start);
 const code=panel.slice(start,end);
 assert.ok(code.includes('committedMenuTicket284.current!==selectedTicket284'));
 assert.ok(code.includes('saveLock284.current!==saving284'));
 assert.ok(code.includes('selected?.id===currentRow284.id?null:selected'));
 assert.ok(!code.includes('setSelectedMessage(null);'));
});
test('v284 synchronous Save lock and account cleanup avoid duplicate and sticky busy state',()=>{
 assert.ok(panel.includes('const saveLock284=useRef<{'));
 assert.ok(panel.includes('!selectedTicket284||saveLock284.current)return;'));
 assert.ok(panel.includes('saveLock284.current=saving284;'));
 assert.ok(panel.includes('if(saveLock284.current===saving284){'));
 assert.ok(panel.includes('saveLock284.current=null;'));
 assert.ok(panel.includes('setSavingMessageId(null);'));
 assert.ok(panel.includes('},[directScope156]);'));
});
test('v284 existing Copy/Forward/Save accessibility controls remain usable',()=>{
 assert.ok(panel.includes('accessibilityLabel="Copy private message"'));
 assert.ok(panel.includes('accessibilityLabel="Forward private message"'));
 assert.ok(panel.includes('accessibilityLabel="Save private message"'));
 assert.ok(panel.includes('onPress={()=>void copyDirectMessage(selectedMessage)}'));
 assert.ok(panel.includes('onPress={()=>forwardDirectMessage284(selectedMessage)}'));
 assert.ok(panel.includes('onPress={()=>void saveDirectText(selectedMessage)}'));
});
test('v284 helper and Direct TSX parse cleanly',()=>{
 for(const [name,source,kind] of [
  ['currentDirectMenuAction284.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
