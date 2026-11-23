import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
 buildUnifiedChats,filterUnifiedChats,togglePinned,toggleArchived,normalizePins,
 MAX_PINNED_CHATS,
} from '../unifiedChats.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const model=read('../unifiedChats.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const app=read('../App.tsx');
const groupId='11111111-1111-4111-8111-111111111111';
const privateId='22222222-2222-4222-8222-222222222222';
const otherId='33333333-3333-4333-8333-333333333333';
const group={activity:{id:groupId,title:'Lacrosse field',start_at:'2026-11-20T10:00:00Z',
 end_at:'2026-11-20T12:00:00Z',status:'ACTIVE'},role:'Joined',unread:0,
 lastIncomingAt:'2026-11-18T15:00:00Z'};
const direct={user_id:privateId,display_name:'Morgan',
 last_message:'Private hello',last_sent_at:'2026-11-19T10:00:00Z',unread_count:2};
const other={...direct,user_id:otherId,display_name:'Alex',unread_count:0};
const groupKey='group:'+groupId;
const privateKey='private:'+privateId;
const keys=rows=>rows.map(x=>x.key);

test('v101 pinned folder supports an authorized pinned group',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[groupKey]);
});
test('v101 pinned folder supports an authorized pinned private conversation',()=>{
 const rows=buildUnifiedChats([group],[direct],[privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[privateKey]);
});
test('v101 pinned folder includes both types in existing ordered pin priority',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey,privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[groupKey,privateKey]);
});
test('v101 pinned folder excludes unpinned chats even when unread',()=>{
 const rows=buildUnifiedChats([group],[direct],[]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','unread')),[privateKey]);
});
test('v101 old pinned preference cannot create an unauthorized group',()=>{
 const rows=buildUnifiedChats([],[direct],[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[]);
});
test('v101 old pinned preference cannot create an unauthorized private chat',()=>{
 const rows=buildUnifiedChats([group],[],[privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[]);
});
test('v101 archived pinned chat is excluded from Pinned',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey,privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned',[groupKey])),[privateKey]);
});
test('v101 archived view still contains the same archived group',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','archived',[groupKey])),[groupKey]);
});
test('v101 unarchiving makes existing authorized pin visible again',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 const archived=toggleArchived([],groupKey);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned',archived)),[]);
 const restored=toggleArchived(archived,groupKey);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned',restored)),[groupKey]);
});
test('v101 pin then unpin immediately updates filtered list',()=>{
 const pinned=togglePinned([],groupKey);
 assert.deepEqual(keys(filterUnifiedChats(buildUnifiedChats([group],[],pinned),'','pinned')),[groupKey]);
 const unpinned=togglePinned(pinned,groupKey);
 assert.deepEqual(keys(filterUnifiedChats(buildUnifiedChats([group],[],unpinned),'','pinned')),[]);
});
test('v101 pinned search only matches the pinned chat title',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey,privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'LACROSSE','pinned')),[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'alex','pinned')),[]);
});
test('v101 private pinned previews can still match existing search',()=>{
 const rows=buildUnifiedChats([group],[direct],[privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'private hello','pinned')),[privateKey]);
});
test('v101 group message bodies are never used as searchable previews',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey,privateKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'Private hello','pinned')),[privateKey]);
});
test('v101 unmodified All folder still displays authorized conversations',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','all')),[groupKey,privateKey]);
});
test('v101 unread folder still follows server-provided positive unread',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','unread')),[privateKey]);
});
test('v101 pinned keys remain UUID validated and capped',()=>{
 assert.deepEqual(normalizePins([groupKey,'group:fake',null,privateKey]),
  [groupKey,privateKey]);
 assert.equal(MAX_PINNED_CHATS,20);
});
test('v101 panel exposes Pinned beside existing folders',()=>{
 assert.ok(panel.includes("{value:'all',label:'All'},{value:'pinned',label:'Pinned'}"));
 for(const folder of ["value:'archived'","value:'unread'","value:'invitations'",
  "value:'groups'","value:'private'"])
  assert.ok(panel.includes(folder),folder);
});
test('v101 only real nonarchived pinned rows contribute to the count',()=>{
 assert.ok(panel.includes('const pinnedCount101=activeRows.filter(row=>row.pinned).length;'));
 assert.ok(panel.includes('const activeRows=rows.filter(row=>!archivedSet.has(row.key));'));
});
test('v101 pinned loading state avoids fake zero and premature empty results',()=>{
 assert.ok(panel.includes("archivedLoaded&&(folder!=='pinned'||pinsReady101)"));
 assert.ok(panel.includes("(folder==='pinned'&&!pinsReady101)"));
 assert.ok(panel.includes("folder!=='pinned'||pinsReady101"));
 assert.ok(panel.includes("item.value==='pinned'?pinsReady101?"));
});
test('v101 existing device pins never leak across account changes',()=>{
 assert.ok(panel.includes('const pinsReady101=pinsLoaded&&pinsLoadedFor101===accountId;'));
 assert.ok(panel.includes('setPinsLoaded(false);setPinsLoadedFor101(null)'));
 assert.ok(panel.includes('setPinsLoaded(true);setPinsLoadedFor101(accountId)'));
 assert.ok(panel.includes('buildUnifiedChats(groups,directs,pinsReady101?pins:[])'));
});
test('v101 pin and archive actions require the current account pin load',()=>{
 assert.ok(panel.includes('if(!pinsReady101)return;'));
 assert.ok(panel.includes('if(!archivedLoaded||!pinsReady101)return;'));
 assert.ok(panel.includes('disabled={!pinsReady101||!archivedLoaded}'));
});
test('v101 pin storage errors are not misrepresented as empty pin lists',()=>{
 assert.ok(panel.includes("folder==='pinned'&&!!pinError?'Pinned chats unavailable'"));
 assert.ok(panel.includes('Pinned chat preferences could not be verified on this device.'));
 assert.ok(panel.includes('setPinError('));
});
test('v101 empty Pinned folder gives actionable and accurate guidance',()=>{
 assert.ok(panel.includes("'No pinned chats'"));
 assert.ok(panel.includes('Archived chats do not appear in Pinned.'));
 assert.ok(panel.includes('Use the ⋮ menu on a conversation'));
});
test('v101 no search results offer an accessible reset to All',()=>{
 assert.ok(panel.includes('accessibilityLabel="Clear chats filters"'));
 assert.ok(panel.includes("folder!=='all'||!!search.trim()"));
 assert.ok(panel.includes("onPress={()=>{setFolder('all');setSearch('');}}"));
});
test('v101 reset button is easy to hit on a small phone',()=>{
 assert.ok(panel.includes('clearFilters101:{minHeight:44'));
 assert.ok(panel.includes('Clear filters · Show all chats'));
});
test('v101 existing chat action and old pin controls are preserved',()=>{
 for(const action of ["onLongPress={()=>showActions(row)}",
  "pinnedChatCue263(row.pinned,archivedSet.has(row.key))", "onPress={()=>showActions(row)}",
  "onPress={()=>open(row)}","onOpenGroup(row.group)","onOpenPrivate(row.peer)"])
  assert.ok(panel.includes(action),action);
 assert.ok(app.includes('onOpenGroup={openChatFromInbox}'));
});
test('v101 server unread values remain separate from local pin state',()=>{
 const rows=buildUnifiedChats([group],[direct],[groupKey]);
 assert.equal(rows.find(x=>x.key===groupKey).unread,0);
 assert.equal(rows.find(x=>x.key===privateKey).unread,2);
 assert.ok(panel.includes('const unreadChats=rows.filter(row=>row.unread>0).length;'));
});
test('v101 no new backend, device permission, or saved message contents',()=>{
 for(const v of ['fetch(', 'axios','expo-contacts','expo-location',
  'SUPABASE_SERVICE_ROLE','setInterval('])
  assert.ok(!model.includes(v),v);
 assert.ok(!panel.includes('/users/search'));
 assert.ok(!panel.includes('SUPABASE_SERVICE_ROLE'));
});
test('v101 both modified TypeScript files parse without syntax diagnostics',()=>{
 for(const [name,source,kind] of [
  ['unifiedChats.ts',model,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
