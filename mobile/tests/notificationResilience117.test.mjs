import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextNotificationPollDelay117,verifiedIncomingNotifications117} from '../notificationResilience117.ts';

const id='00000000-0000-0000-0000-000000000009';
const activity='00000000-0000-0000-0000-000000000001';
const valid={id,activity_id:activity,sent_at:'2026-11-19T03:00:00Z'};
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const backend=readFileSync(new URL('../../backend/app/main.py',import.meta.url),'utf8');

test('v117 healthy poll keeps 15 second foreground cadence',()=>{
 assert.equal(nextNotificationPollDelay117(0),15_000);
});
test('v117 failures back off from 30 to 60 to 120 seconds',()=>{
 assert.deepEqual([1,2,3,4,10,100].map(nextNotificationPollDelay117),
 [30_000,60_000,120_000,120_000,120_000,120_000]);
});
test('v117 corrupt failure streak cannot schedule unbounded timer',()=>{
 for(const count of [NaN,Infinity,-1,1.5,undefined,null,'3']){
  assert.equal(nextNotificationPollDelay117(count),15_000);
 }
});
test('v117 normal authenticated feed keeps only allowed metadata',()=>{
 assert.deepEqual(verifiedIncomingNotifications117([{...valid,content:'private text',
    email:'private@invalid.example',secret:'do-not-render'}]),[valid]);
});
test('v117 accepts an empty verified feed without fabricating unread rows',()=>{
 assert.deepEqual(verifiedIncomingNotifications117([]),[]);
});
test('v117 rejects non-array or oversized response without clearing last known data',()=>{
 for(const source of [null,undefined,'not json',{},Array.from({length:501},()=>valid)])
   assert.throws(()=>verifiedIncomingNotifications117(source),/Invalid notification feed/);
});
test('v117 malformed date, UUID, missing id and duplicate message are not accepted',()=>{
 for(const input of [
  [{...valid,id:'fake'}],[{...valid,activity_id:'other'}],
  [{...valid,sent_at:'not a date'}],[{...valid,sent_at:'2099'.repeat(12)}],
  [{...valid,id:null}],[{...valid,sent_at:null}], [valid,valid], [null],[[]],
 ]){
  assert.throws(()=>verifiedIncomingNotifications117(input),/Invalid notification record/);
 }
});
test('v117 bounded 500 records remain supported and in server order',()=>{
 const rows=Array.from({length:500},(_,i)=>({...valid,id:'00000000-0000-0000-0000-'+
   String(i+1).padStart(12,'0')}));
 const result=verifiedIncomingNotifications117(rows);
 assert.equal(result.length,500);
 assert.equal(result[0].id,rows[0].id);
 assert.equal(result.at(-1).id,rows.at(-1).id);
});
test('v117 polling schedules only after settled result, never overlaps setInterval',()=>{
 const start=app.indexOf('  // Poll lightweight RLS-scoped message metadata');
 const end=app.indexOf('  // Only messages ACTUALLY loaded',start);
 assert.ok(start>=0&&end>start);
 const section=app.slice(start,end);
 assert.ok(section.includes('verifiedIncomingNotifications117(rows)'));
 assert.ok(section.includes('setIncomingEvents(verified117)'));
 assert.ok(section.includes('failures117 = 0'));
 assert.ok(section.includes('failures117 = Math.min(3, failures117 + 1)'));
 assert.ok(section.includes('nextTimer117 = setTimeout'));
 assert.ok(section.includes('nextNotificationPollDelay117(failures117)'));
 assert.ok(section.includes('if (!active || !sessionEpoch.current.isCurrent(generation)) return;'));
 assert.ok(section.includes('clearTimeout(nextTimer117)'));
 assert.ok(!section.includes('setInterval('));
 assert.ok(!section.includes('setIncomingEvents([])'));
});
test('v117 account change clears notification feed only at correct owner boundary',()=>{
 assert.ok(app.includes('setReadMarkers(null); setIncomingEvents([]);'));
 assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
 assert.ok(app.includes('if (!token || !userId || !readMarkers || !isForeground) return;'));
});
test('v117 backend fallback uses only verified JWT-scoped reads and no message bodies',()=>{
 assert.ok(backend.includes('scoped = new_client(user.token)'));
 assert.ok(backend.includes("select('id,sent_at,chat_id')"));
 assert.ok(backend.includes("select('id,activity_id').in_('id', batch).limit(80)"));
 assert.ok(backend.includes('for offset in range(0, len(chat_ids), 80)'));
 const start=backend.indexOf("@app.get('/api/v1/me/chat-notifications')");
 const end=backend.indexOf("@app.get('/api/v1/me/organized')",start);
 const section=backend.slice(start,end);
 assert.ok(!section.includes('new_client()'));
 assert.ok(!section.includes("select('*')"));
 assert.ok(!section.includes("select('content')"));
 assert.ok(!section.includes("select('*')"));
 assert.ok(section.includes('query_data(scoped.table('));
 assert.ok(section.includes("raise HTTPException(503, 'Chat notifications unavailable')"));
});
test('v117 TypeScript helper parses cleanly without added app dependencies',()=>{
 const source=readFileSync(new URL('../notificationResilience117.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('notificationResilience117.ts',source,
   ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics,[]);
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('EXPO_PUBLIC_'));
});
