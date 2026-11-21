import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {buildUnifiedChats,filterUnifiedChats,movePinnedChat102,normalizePins,PinnedChatStore} from '../unifiedChats.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const model=read('../unifiedChats.ts'),panel=read('../UnifiedChatsPanel.tsx');
const idA='11111111-1111-4111-8111-111111111111';
const idB='22222222-2222-4222-8222-222222222222';
const idC='33333333-3333-4333-8333-333333333333';
const idHidden='44444444-4444-4444-8444-444444444444';
const A='group:'+idA,B='private:'+idB,C='group:'+idC,H='private:'+idHidden;
const group=id=>({activity:{id,title:'Activity '+id,start_at:'2026-11-24T10:00:00Z',
 end_at:'2026-11-24T11:00:00Z',status:'ACTIVE'},role:'Joined',unread:0,lastIncomingAt:null});
const direct={user_id:idB,display_name:'Friend',last_message:'Hello',
 last_sent_at:'2026-11-19T09:00:00Z',unread_count:1};
const keys=rows=>rows.map(row=>row.key);

test('v102 moves visible group/private pins up and down with no changed membership',()=>{
 const before=[A,B,C],after=movePinnedChat102(before,B,'up',[A,B,C]);
 assert.deepEqual(after,[B,A,C]);
 assert.deepEqual(movePinnedChat102(after,B,'down',[A,B,C]),before);
 assert.deepEqual(before,[A,B,C]);
 const rows=buildUnifiedChats([group(idA),group(idC)],[direct],after);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[B,A,C]);
});
test('v102 first and last pins cannot cross boundaries',()=>{
 assert.deepEqual(movePinnedChat102([A,B,C],A,'up',[A,B,C]),[A,B,C]);
 assert.deepEqual(movePinnedChat102([A,B,C],C,'down',[A,B,C]),[A,B,C]);
});
test('v102 stale preferences cannot become phantom reorder neighbors',()=>{
 assert.deepEqual(movePinnedChat102([H,A,B],A,'up',[A,B]),[H,A,B]);
 assert.deepEqual(movePinnedChat102([H,A,B],B,'up',[A,B]),[H,B,A]);
 assert.deepEqual(movePinnedChat102([A,H,B],B,'up',[A,B]),[B,H,A]);
});
test('v102 unpinned, malformed and inaccessible keys never change preferences',()=>{
 const before=[A,B];
 for(const key of [C,H,'private:bad','group:../evil'])
  assert.deepEqual(movePinnedChat102(before,key,'up',[A,B,C]),before);
 assert.deepEqual(movePinnedChat102(before,A,'down',[B]),before);
 assert.deepEqual(movePinnedChat102(before,A,'sideways',[A,B]),before);
});
test('v102 other filters and server unread remain unaffected',()=>{
 const rows=buildUnifiedChats([group(idA)],[direct],movePinnedChat102([A,B],B,'up',[A,B]));
 assert.deepEqual(keys(filterUnifiedChats(rows,'','pinned')),[B,A]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','unread')),[B]);
 assert.deepEqual(keys(filterUnifiedChats(rows,'','groups')),[A]);
 assert.equal(rows.find(row=>row.key===B).unread,1);
});
test('v102 ordered preference persists without message bodies',async()=>{
 const values=new Map();
 const store=new PinnedChatStore({
  async getItemAsync(key){return values.get(key)??null;},
  async setItemAsync(key,value){values.set(key,value);},
 });
 const account='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 await store.save(account,movePinnedChat102([A,B],B,'up',[A,B]));
 assert.deepEqual(await store.load(account),[B,A]);
 assert.ok(![...values.values()].some(value=>value.includes('Hello')));
 assert.deepEqual(normalizePins([B,A,B]),[B,A]);
});
test('v102 arrows appear only in Pinned with empty local search',()=>{
 assert.ok(panel.includes("folder==='pinned'&&!search.trim()&&row.pinned"));
 assert.ok(panel.includes("folder==='pinned'&&pinsReady101&&pinnedOrder102.length>1&&!search.trim()"));
});
test('v102 reorder only considers currently authorized nonarchived pinned rows',()=>{
 assert.ok(panel.includes('const pinnedOrder102=activeRows.filter(row=>row.pinned).map(row=>row.key);'));
 assert.ok(panel.includes('movePinnedChat102(previous,row.key,direction,pinnedOrder102)'));
});
test('v102 arrows are accessible, guarded at first/last and 44pt',()=>{
 assert.ok(panel.includes('reorderButton102:{minWidth:44,minHeight:44'));
 assert.ok(panel.includes('Move pinned chat up:'));
 assert.ok(panel.includes('Move pinned chat down:'));
 assert.ok(panel.includes('pinnedOrder102[0]===row.key'));
 assert.ok(panel.includes('pinnedOrder102[pinnedOrder102.length-1]===row.key'));
 assert.ok(panel.includes('if(!pinsReady101||!archivedLoaded||archivedSet.has(row.key))return;'));
});
test('v102 serialized pin writes are reused by reorder actions',()=>{
 assert.ok(panel.includes('function savePins102(next:string[])'));
 assert.ok(panel.includes('saveQueue.current=saveQueue.current.catch(()=>{}).then(()=>pinStore.save(accountId,next));'));
 assert.ok(panel.includes('savePins102(next);'));
});
test('v102 introduces no backend, new permission or message persistence',()=>{
 assert.ok(!model.includes('fetch('));
 assert.ok(!panel.includes('SUPABASE_SERVICE_ROLE'));
 assert.ok(!panel.includes('expo-location'));
});
test('v102 touched TypeScript files parse without diagnostics',()=>{
 for(const [name,source,kind] of [['unifiedChats.ts',model,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX]]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
