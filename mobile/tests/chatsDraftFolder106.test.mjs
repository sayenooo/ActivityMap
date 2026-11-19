import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';
import {scanDraftIndicators106} from '../draftInbox106.ts';
import {buildUnifiedChats,filterUnifiedChats,sortUnifiedChats103} from '../unifiedChats.ts';
import {filterHiddenPreviewSearch105} from '../chatPreviewPrivacy105.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../UnifiedChatsPanel.tsx');
const helper=read('../draftInbox106.ts');
const vaultSource=read('../chatDraftVault106.ts');
const hook=read('../useChatDraft.ts');
const model=read('../unifiedChats.ts');
const accountA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const accountB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const groupId='11111111-1111-4111-8111-111111111111';
const privateId='22222222-2222-4222-8222-222222222222';
const otherId='33333333-3333-4333-8333-333333333333';
const groupKey='group:'+groupId, privateKey='private:'+privateId, otherKey='private:'+otherId;
const group={activity:{id:groupId,title:'Saturday hiking',start_at:'2026-11-28T09:00:00Z',
 end_at:'2026-11-28T11:00:00Z',status:'ACTIVE'},role:'Joined',unread:0,
 lastIncomingAt:'2026-11-19T10:00:00Z'};
const dm={user_id:privateId,display_name:'Alex',last_message:'hello from server',
 last_sent_at:'2026-11-19T11:00:00Z',unread_count:2};
const other={...dm,user_id:otherId,display_name:'No draft',unread_count:0};
function mockStorage(){
 const values=new Map();
 return {values,async getItemAsync(key){return values.get(key)??null;},
 async setItemAsync(key,value){values.set(key,value);},
 async deleteItemAsync(key){values.delete(key);}};
}
const makeRows=()=>buildUnifiedChats([group],[dm,other],[]);

test('v106 scans authorized group and private drafts only, without returning text',async()=>{
 const mock=mockStorage(),vault=new ChatDraftStore(mock);
 await vault.save(accountA,'group',groupId,'Meet at 9 tomorrow');
 await vault.save(accountA,'private',privateId,'Unsent secret');
 const keys=await scanDraftIndicators106(accountA,makeRows(),vault);
 assert.deepEqual(keys,[privateKey,groupKey]);
 assert.ok(keys.every(key=>!key.includes('Unsent')&&!key.includes('tomorrow')));
});

test('v106 no drafts returns no keys and does not invent a chat',async()=>{
 const vault=new ChatDraftStore(mockStorage());
 assert.deepEqual(await scanDraftIndicators106(accountA,makeRows(),vault),[]);
 assert.deepEqual(filterUnifiedChats(makeRows(),'','drafts',[],[]),[]);
});

test('v106 draft-only folder does not display read or unread rows without a draft',()=>{
 const rows=makeRows();
 assert.deepEqual(filterUnifiedChats(rows,'','drafts',[],[groupKey]).map(x=>x.key),[groupKey]);
 assert.deepEqual(filterUnifiedChats(rows,'','unread',[],[groupKey]).map(x=>x.key),[privateKey]);
 assert.equal(filterUnifiedChats(rows,'','all',[],[groupKey]).length,3);
});

test('v106 archived drafts are excluded from Drafts, not destroyed',()=>{
 const rows=makeRows();
 assert.deepEqual(filterUnifiedChats(rows,'','drafts',[groupKey],[groupKey,privateKey])
   .map(x=>x.key),[privateKey]);
 assert.deepEqual(filterUnifiedChats(rows,'','archived',[groupKey],[groupKey,privateKey])
   .map(x=>x.key),[groupKey]);
});

test('v106 only signed-in authorized chats can be scanned, even for stale saved keys',async()=>{
 const mock=mockStorage(),vault=new ChatDraftStore(mock);
 const stale='44444444-4444-4444-8444-444444444444';
 await vault.save(accountA,'private',stale,'Private chat access revoked');
 await vault.save(accountA,'private',privateId,'Existing friend');
 const available=await scanDraftIndicators106(accountA,[makeRows()[0]],vault);
 assert.deepEqual(available,[privateKey]);
 assert.equal(available.includes('private:'+stale),false);
});

test('v106 account scoped drafts cannot reveal one users draft to another',async()=>{
 const storage=mockStorage(),vault=new ChatDraftStore(storage);
 await vault.save(accountA,'private',privateId,'From A');
 await vault.save(accountB,'group',groupId,'From B');
 assert.deepEqual(await scanDraftIndicators106(accountA,makeRows(),vault),[privateKey]);
 assert.deepEqual(await scanDraftIndicators106(accountB,makeRows(),vault),[groupKey]);
});

test('v106 nonblank drafts count, whitespace-only drafts do not',async()=>{
 const storage=mockStorage(),vault=new ChatDraftStore(storage);
 await vault.save(accountA,'group',groupId,'    ');
 await vault.save(accountA,'private',privateId,'... ');
 assert.deepEqual(await scanDraftIndicators106(accountA,makeRows(),vault),[privateKey]);
});

test('v106 successful composer send removes draft from folder on rescan',async()=>{
 const storage=mockStorage(),vault=new ChatDraftStore(storage);
 await vault.save(accountA,'private',privateId,'Pending message');
 assert.deepEqual(await scanDraftIndicators106(accountA,makeRows(),vault),[privateKey]);
 await vault.save(accountA,'private',privateId,'');
 assert.deepEqual(await scanDraftIndicators106(accountA,makeRows(),vault),[]);
});

test('v106 race between quick composer save and inbox scan sees latest queued edit',async()=>{
 const storage=mockStorage(),base=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(key,value)=>{
  if(value==='draft 1')await new Promise(resolve=>setTimeout(resolve,12));
  await base(key,value);
 };
 const vault=new ChatDraftStore(storage);
 const first=vault.save(accountA,'private',privateId,'draft 1');
 const second=vault.save(accountA,'private',privateId,'draft 2');
 const found=scanDraftIndicators106(accountA,makeRows(),vault);
 await Promise.all([first,second]);
 assert.deepEqual(await found,[privateKey]);
 assert.equal(await vault.load(accountA,'private',privateId),'draft 2');
});

test('v106 scanner deduplicates valid input and rejects malformed or mismatched scopes',async()=>{
 const vault=new ChatDraftStore(mockStorage());
 await vault.save(accountA,'private',privateId,'Valid');
 const rows=[{key:privateKey,kind:'private'}, {key:privateKey,kind:'private'},
  {key:'group:'+privateId,kind:'private'}, {key:'private:bad',kind:'private'}];
 assert.deepEqual(await scanDraftIndicators106(accountA,rows,vault),[privateKey]);
 await assert.rejects(()=>scanDraftIndicators106('invalid',rows,vault),/Invalid account/);
});

test('v106 scan errors are propagated, not converted into false empty results',async()=>{
 const vault={async load(){throw new Error('SecureStore locked');}};
 await assert.rejects(()=>scanDraftIndicators106(accountA,makeRows(),vault),/SecureStore locked/);
});

test('v106 draft scanning is bounded at eight concurrent SecureStore reads',async()=>{
 let inFlight=0,max=0;
 const rows=Array.from({length:33},(_,i)=>({
  key:'group:'+i.toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111',
  kind:'group',
 }));
 const vault={async load(){inFlight++;max=Math.max(max,inFlight);
  await new Promise(resolve=>setTimeout(resolve,2));inFlight--;return 'some draft';}};
 assert.equal((await scanDraftIndicators106(accountA,rows,vault)).length,33);
 assert.ok(max<=8);
});

test('v106 Drafts folder respects local search, sorting and privacy-aware search',()=>{
 const rows=sortUnifiedChats103(buildUnifiedChats([group],[dm,other],[groupKey]),'unread-first');
 assert.deepEqual(filterUnifiedChats(rows,'hiking','drafts',[],[groupKey,privateKey])
   .map(x=>x.key),[groupKey]);
 assert.deepEqual(filterHiddenPreviewSearch105(
  filterUnifiedChats(rows,'hello','drafts',[],[groupKey,privateKey]),'hello',true),[]);
});

test('v106 folder and pencil marker never display unsent draft plaintext',()=>{
 assert.ok(panel.includes("{value:'drafts',label:'Drafts'}"));
 assert.ok(panel.includes('draftSet106.has(row.key)'));
 assert.ok(panel.includes("draftSet106.has(row.key)?'Draft · Continue writing'"));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('accessibilityLabel="Unsent draft"'));
 assert.ok(!panel.includes('Meet at 9 tomorrow'));
});

test('v106 shows loading, empty and honest SecureStore error states',()=>{
 assert.ok(panel.includes("folder==='drafts'&&!draftsReady106"));
 assert.ok(panel.includes("folder==='drafts'&&draftCount106===0?'No saved drafts'"));
 assert.ok(panel.includes("folder==='drafts'&&!!draftError106?'Drafts unavailable'"));
 assert.ok(panel.includes('Could not load saved drafts from this device.'));
 assert.ok(panel.includes('Your existing drafts have not been erased.'));
});

test('v106 secure composer and inbox share the exact same vault instance',()=>{
 assert.ok(vaultSource.includes('export const chatDraftVault106=new ChatDraftStore(SecureStore)'));
 assert.ok(hook.includes('const drafts=chatDraftVault106;'));
 assert.ok(panel.includes('scanDraftIndicators106(accountId,rows,chatDraftVault106)'));
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
});

test('v106 scan cancellation is account bounded and never re-grants chat access',()=>{
 assert.ok(panel.includes('return ()=>{active=false;};'));
 assert.ok(panel.includes('draftState106.accountId===accountId'));
 assert.ok(panel.includes('rows.map(row=>row.key).sort().join'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('SUPABASE_SERVICE_ROLE'));
});

test('v106 touched source files parse with TypeScript syntax diagnostics empty',()=>{
 for(const [name,source,kind] of [
 ['draftInbox106.ts',helper,ts.ScriptKind.TS],
 ['chatDraftVault106.ts',vaultSource,ts.ScriptKind.TS],
 ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ['unifiedChats.ts',model,ts.ScriptKind.TS],
 ['useChatDraft.ts',hook,ts.ScriptKind.TS],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
