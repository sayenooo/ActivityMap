import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {buildUnifiedChats,filterUnifiedChats,sortUnifiedChats103} from '../unifiedChats.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../UnifiedChatsPanel.tsx');
const model=read('../unifiedChats.ts');
const idA='11111111-1111-4111-8111-111111111111';
const idB='22222222-2222-4222-8222-222222222222';
const idC='33333333-3333-4333-8333-333333333333';
const idD='44444444-4444-4444-8444-444444444444';
const idE='55555555-5555-4555-8555-555555555555';
const group=(id,title,unread,time)=>({
 activity:{id,title,start_at:'2026-11-26T09:00:00Z',end_at:'2026-11-26T11:00:00Z',
  status:'ACTIVE'},
 role:'Joined',unread,lastIncomingAt:time,
});
const direct=(id,name,unread,time)=>({
 user_id:id,display_name:name,last_message:'Hello',last_sent_at:time,unread_count:unread,
});
const A='group:'+idA,B='private:'+idB,C='group:'+idC,D='private:'+idD,E='group:'+idE;
const groups=[
 group(idA,'Old read',0,'2026-11-17T10:00:00Z'),
 group(idC,'New unread',3,'2026-11-19T07:00:00Z'),
 group(idE,'Old unread',1,'2026-11-17T08:00:00Z'),
];
const directs=[
 direct(idB,'Latest read',0,'2026-11-19T09:00:00Z'),
 direct(idD,'Middle unread',2,'2026-11-18T08:00:00Z'),
];
const keys=rows=>rows.map(x=>x.key);
const inbox=()=>buildUnifiedChats(groups,directs,[]);

test('v103 default Recent leaves original recency ordering unchanged',()=>{
 const rows=inbox(),before=keys(rows);
 assert.deepEqual(before,[B,C,D,A,E]);
 assert.deepEqual(keys(sortUnifiedChats103(rows,'recent')),before);
 assert.notStrictEqual(sortUnifiedChats103(rows,'recent'),rows);
});
test('v103 unread-first prioritizes unread without losing recency within each cohort',()=>{
 assert.deepEqual(keys(sortUnifiedChats103(inbox(),'unread-first')),[C,D,E,B,A]);
});
test('v103 pinned order beats unread-first, even pinned read above unpinned unread',()=>{
 const rows=buildUnifiedChats(groups,directs,[A,B]);
 assert.deepEqual(keys(sortUnifiedChats103(rows,'unread-first')),[A,B,C,D,E]);
 assert.deepEqual(keys(sortUnifiedChats103(rows,'recent')),[A,B,C,D,E]);
});
test('v103 pinned manual order never changes even when one pinned chat is unread',()=>{
 const rows=buildUnifiedChats(groups,directs,[B,C]);
 assert.deepEqual(keys(sortUnifiedChats103(rows,'unread-first')).slice(0,2),[B,C]);
});
test('v103 order toggle does not mutate input arrays or unread numbers',()=>{
 const rows=inbox(),original=keys(rows),unreadBefore=rows.map(row=>row.unread);
 const sorted=sortUnifiedChats103(rows,'unread-first');
 assert.deepEqual(keys(rows),original);
 assert.deepEqual(rows.map(row=>row.unread),unreadBefore);
 assert.deepEqual(sorted.map(row=>row.unread),[3,2,1,0,0]);
});
test('v103 searching in unread-first retains same matching authorized group',()=>{
 const sorted=sortUnifiedChats103(inbox(),'unread-first');
 assert.deepEqual(keys(filterUnifiedChats(sorted,'Old read','all')),[A]);
 assert.deepEqual(keys(filterUnifiedChats(sorted,'','groups')),[C,E,A]);
});
test('v103 unread folder contains only truly unread server rows',()=>{
 const sorted=sortUnifiedChats103(inbox(),'unread-first');
 assert.deepEqual(keys(filterUnifiedChats(sorted,'','unread')),[C,D,E]);
 assert.deepEqual(keys(filterUnifiedChats(sorted,'','private')),[D,B]);
});
test('v103 archive filter and archived membership stay unchanged',()=>{
 const rows=sortUnifiedChats103(inbox(),'unread-first');
 assert.deepEqual(keys(filterUnifiedChats(rows,'','all',[C])),[D,E,B,A]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','archived',[C])),[C]);
});
test('v103 no rows and single row remain safe',()=>{
 assert.deepEqual(sortUnifiedChats103([],'unread-first'),[]);
 const row=inbox().slice(0,1);
 assert.deepEqual(sortUnifiedChats103(row,'unread-first'),row);
});
test('v103 both sorting controls are accessible and have >=44pt targets',()=>{
 assert.ok(panel.includes("label:'Recent'"));
 assert.ok(panel.includes("label:'Unread first'"));
 assert.ok(panel.includes('accessibilityState={{selected:sortMode103===option.value}}'));
 assert.ok(panel.includes('sortChoice103:{minHeight:44'));
 assert.ok(panel.includes("folder!=='pinned'&&<View style={styles.sortBar103}>"));
});
test('v103 sort setting is transient and bound to current account ID',()=>{
 assert.ok(panel.includes("sortPreference103.accountId===accountId?sortPreference103.mode:'recent'"));
 assert.ok(panel.includes('setSortPreference103({accountId,mode:option.value})'));
 assert.ok(!model.includes('activitymap_sort'));
});
test('v103 search, pin priority, folder and authorization remain intact',()=>{
 assert.ok(panel.includes('filterUnifiedChats(sortedRows103,search,folder,archived)'));
 assert.ok(panel.includes('const rows=useMemo(()=>buildUnifiedChats(groups,directs,pinsReady101?pins:[])'));
 assert.ok(panel.includes('const pinnedOrder102=activeRows.filter(row=>row.pinned).map(row=>row.key);'));
 assert.ok(panel.includes('sortUnifiedChats103(rows,sortMode103)'));
});
test('v103 local sort introduces no network or backend writes',()=>{
 assert.ok(!model.includes('fetch('));
 assert.ok(!panel.includes('SUPABASE_SERVICE_ROLE'));
 assert.ok(!panel.includes('expo-location'));
});
test('v103 both touched TS/TSX files parse without diagnostics',()=>{
 for(const [filename,source,kind] of [
   ['unifiedChats.ts',model,ts.ScriptKind.TS],
   ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],filename);
 }
});
