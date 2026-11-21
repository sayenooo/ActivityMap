import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {reconcileDirectPoll133} from '../directPoll133.ts';
import {mergeDirectMessages} from '../directMessages.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const poll=read('../directPoll133.ts');
const panel=read('../DirectChatPanel.tsx');
const stamp='2026-11-21T10:00:00Z';
const row=(id,extra={})=>({
 id,sender_id:'user',content:'Message '+id,sent_at:stamp,...extra,
});
const ordered=(size)=>Array.from({length:size},(_,i)=>row('id-'+String(i).padStart(3,'0'),{
 sent_at:new Date(Date.parse(stamp)+i*1000).toISOString(),
}));

test('v147 existing empty polling remains exactly referentially stable',()=>{
 const previous=[];
 assert.strictEqual(reconcileDirectPoll133(previous,[]),previous);
});
test('v147 one hundred identical polled rows still preserve the whole array',()=>{
 const prev=ordered(100);
 const result=reconcileDirectPoll133(prev,prev.map(m=>({...m})));
 assert.strictEqual(result,prev);
});
test('v147 new message keeps old object references rather than recreating the thread',()=>{
 const prev=ordered(5);
 const next=reconcileDirectPoll133(prev,[row('last',{sent_at:'2026-11-21T12:00:00Z'})]);
 assert.notStrictEqual(next,prev);
 for(let i=0;i<prev.length;i++)assert.strictEqual(next[i],prev[i]);
 assert.equal(next.at(-1).id,'last');
});
test('v147 a single edit replaces only the modified bubble object',()=>{
 const prev=ordered(6), edited={...prev[2],content:'Edited',edited_at:'2026-11-21T11:00:00Z'};
 const next=reconcileDirectPoll133(prev,[edited]);
 assert.equal(next.length,prev.length);
 for(let i=0;i<prev.length;i++)
  assert.equal(next[i]===prev[i],i!==2,'row '+i);
 assert.equal(next[2].content,'Edited');
});
test('v147 deleting a message invalidates that bubble and clears its reactions',()=>{
 const prev=ordered(3);
 prev[1].reactions=[{emoji:'👍',count:1,mine:true}];
 const next=reconcileDirectPoll133(prev,[{...prev[1],content:'Deleted message',deleted_at:'now'}]);
 assert.strictEqual(next[0],prev[0]);
 assert.notStrictEqual(next[1],prev[1]);
 assert.deepEqual(next[1].reactions,[]);
 assert.strictEqual(next[2],prev[2]);
});
test('v147 read-receipt updates preserve every other bubble reference',()=>{
 const prev=ordered(4).map(r=>({...r,read_at:null}));
 const next=reconcileDirectPoll133(prev,[{...prev[3],read_at:'2026-11-21T11:00:00Z'}]);
 prev.slice(0,3).forEach((r,i)=>assert.strictEqual(next[i],r));
 assert.notStrictEqual(next[3],prev[3]);
 assert.equal(next[3].read_at,'2026-11-21T11:00:00Z');
});
test('v147 a reaction count change updates exactly one row',()=>{
 const prev=ordered(3);
 prev[1].reactions=[{emoji:'👍',count:1,mine:false}];
 const next=reconcileDirectPoll133(prev,[{...prev[1],reactions:[{emoji:'👍',count:2,mine:false}]}]);
 assert.strictEqual(next[0],prev[0]);
 assert.notStrictEqual(next[1],prev[1]);
 assert.strictEqual(next[2],prev[2]);
 assert.equal(next[1].reactions[0].count,2);
});
test('v147 a reaction ownership change cannot retain stale selected state',()=>{
 const prev=[row('a',{reactions:[{emoji:'❤️',count:1,mine:false}]}),row('b')];
 const next=reconcileDirectPoll133(prev,[row('a',{reactions:[{emoji:'❤️',count:1,mine:true}]})]);
 assert.notStrictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[1]);
 assert.equal(next[0].reactions[0].mine,true);
});
test('v147 an equivalent reaction response preserves the whole prior array',()=>{
 const prev=[row('a',{reactions:[{emoji:'👍',count:1,mine:false}]}),row('b')];
 const next=reconcileDirectPoll133(prev,[row('a',{
  reactions:[{emoji:'👍',count:1,mine:false}]
 })]);
 assert.strictEqual(next,prev);
});
test('v147 unchanged rows with reactions retain original nested reaction arrays',()=>{
 const prev=ordered(3);
 prev[1].reactions=[{emoji:'👍',count:1,mine:false}];
 const next=reconcileDirectPoll133(prev,[row('new',{sent_at:'2026-11-21T12:00:00Z'})]);
 assert.strictEqual(next[1],prev[1]);
 assert.strictEqual(next[1].reactions,prev[1].reactions);
});
test('v147 a changed sender is not mistaken for the original identity',()=>{
 const prev=[row('a'),row('b')];
 const next=reconcileDirectPoll133(prev,[{...prev[0],sender_id:'different'}]);
 assert.notStrictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[1]);
});
test('v147 changed reply reference updates while unrelated messages remain stable',()=>{
 const id='11111111-1111-4111-8111-111111111111';
 const prev=[row('a'),row('b',{reply_to_id:null}),row('c')];
 const next=reconcileDirectPoll133(prev,[{...prev[1],reply_to_id:id}]);
 assert.strictEqual(next[0],prev[0]);
 assert.notStrictEqual(next[1],prev[1]);
 assert.strictEqual(next[2],prev[2]);
 assert.equal(next[1].reply_to_id,id);
});
test('v147 an omitted legacy reply reference remains unchanged',()=>{
 const id='11111111-1111-4111-8111-111111111111';
 const prev=[row('a',{reply_to_id:id})];
 assert.strictEqual(reconcileDirectPoll133(prev,[row('a')]),prev);
});
test('v147 a future primitive backend field updates only its own message',()=>{
 const prev=[row('a',{future_flag:'old'}),row('b')];
 const next=reconcileDirectPoll133(prev,[row('a',{future_flag:'new'})]);
 assert.notStrictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[1]);
 assert.equal(next[0].future_flag,'new');
});
test('v147 future object fields are not silently frozen under equal-looking data',()=>{
 const prev=[row('a',{future_data:{value:1}}),row('b')];
 const next=reconcileDirectPoll133(prev,[row('a',{future_data:{value:1}})]);
 assert.notStrictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[1]);
});
test('v147 corrupted older row cannot crash a same-length reconciliation',()=>{
 const previous=[null,row('b')];
 const next=reconcileDirectPoll133(previous,[row('a')]);
 assert.deepEqual(next.map(message=>message.id),['a','b']);
 assert.strictEqual(next[1],previous[1]);
});
test('v147 invalid new rows do not invalidate accepted UI state',()=>{
 const prev=ordered(3);
 assert.strictEqual(reconcileDirectPoll133(prev,[{...prev[1],content:''}]),prev);
});
test('v147 a full one-hundred message history retains 99 references after append',()=>{
 const prev=ordered(100);
 const next=reconcileDirectPoll133(prev,[row('latest',{sent_at:'2026-11-21T12:00:00Z'})]);
 assert.equal(next.length,100);
 assert.equal(next[0].id,prev[1].id);
 for(let i=0;i<99;i++)assert.strictEqual(next[i],prev[i+1]);
 assert.equal(next.at(-1).id,'latest');
});
test('v147 changing a sent timestamp preserves the unchanged peers in sorted order',()=>{
 const prev=ordered(3);
 const next=reconcileDirectPoll133(prev,[{...prev[1],sent_at:'2026-11-21T12:00:00Z'}]);
 assert.deepEqual(next.map(r=>r.id),['id-000','id-002','id-001']);
 assert.strictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[2]);
 assert.notStrictEqual(next[2],prev[1]);
});
test('v147 merging a valid new ID never aliases a different older ID',()=>{
 const prev=[row('a'),row('b')],incoming=[row('c',{sent_at:'2026-11-21T12:00:00Z'})];
 const next=reconcileDirectPoll133(prev,incoming);
 assert.notStrictEqual(next.at(-1),prev[0]);
 assert.notStrictEqual(next.at(-1),prev[1]);
 assert.strictEqual(next[0],prev[0]);
 assert.strictEqual(next[1],prev[1]);
});
test('v147 never mutates the prior history or API payload',()=>{
 const prev=ordered(2),incoming=[{...prev[0],content:'Edited'}];
 const before=JSON.stringify([prev,incoming]);
 reconcileDirectPoll133(prev,incoming);
 assert.equal(JSON.stringify([prev,incoming]),before);
});
test('v147 reconciled values remain exactly identical to established merge behavior',()=>{
 const prev=ordered(20),incoming=[
  {...prev[3],content:'updated'},
  {...prev[10],read_at:'2026-11-21T11:00:00Z'},
  row('latest',{sent_at:'2026-11-21T12:00:00Z'}),
 ];
 assert.deepEqual(reconcileDirectPoll133(prev,incoming),mergeDirectMessages(prev,incoming));
});
test('v147 steady-state and new message polling remain wired to the authenticated DM panel',()=>{
 assert.ok(panel.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(panel.includes('const [pendingDirect131,setPendingDirect131]=useState<DirectOutboxMessage131[]>([])'));
 assert.ok(panel.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
});
test('v147 source reuses only rows with identical data and stable server IDs',()=>{
 assert.ok(poll.includes('const oldById=new Map<string,DirectMessage>();'));
 assert.ok(poll.includes('if(validDirectMessage(row))oldById.set(row.id,row);'));
 assert.ok(poll.includes('return old&&sameDirectRow133(old,row)?old:row;'));
 assert.ok(poll.includes('const merged=mergeDirectMessages(previous,incoming)'));
});
test('v147 does not introduce network, storage, bypasses or mutation side effects',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setTimeout(','setInterval(', 'onSend(', 'onRead('])
  assert.ok(!poll.includes(bad),bad);
});
test('v147 TypeScript helper and unchanged DM screen remain syntax valid',()=>{
 for(const [name,source,kind] of [
  ['directPoll133.ts',poll,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const file=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
