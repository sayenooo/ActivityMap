import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatPreviewStore105,normalizeChatPreview105,
 filterHiddenPreviewSearch105,HIDDEN_PREVIEW105} from '../chatPreviewPrivacy105.ts';
import {buildUnifiedChats,filterUnifiedChats,sortUnifiedChats103} from '../unifiedChats.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../UnifiedChatsPanel.tsx');
const privacyModule=read('../chatPreviewPrivacy105.ts');
const accountA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const accountB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const groupId='11111111-1111-4111-8111-111111111111';
const privateId='22222222-2222-4222-8222-222222222222';
const group={activity:{id:groupId,title:'Hiking friends',start_at:'2026-11-20T10:00:00Z',
 end_at:'2026-11-20T12:00:00Z',status:'ACTIVE'},role:'Joined',unread:3,
 lastIncomingAt:'2026-11-19T08:00:00Z'};
const direct={user_id:privateId,display_name:'Alex',last_message:'Sensitive conversation',
 last_sent_at:'2026-11-19T09:00:00Z',unread_count:1};

test('v105 no saved preference defaults to showing previews',async()=>{
 const store=new ChatPreviewStore105({
  async getItemAsync(){return null;},async setItemAsync(){},
 });
 assert.equal(await store.load(accountA),'show');
});
test('v105 only valid hide flag is recognized',()=>{
 assert.equal(normalizeChatPreview105('hide'),'hide');
 for(const invalid of ['Hide','hide ','show',null,{},[],2])
  assert.equal(normalizeChatPreview105(invalid),'show');
});
test('v105 account-isolated SecureStore writes contain only a small preference',async()=>{
 const values=new Map();
 const store=new ChatPreviewStore105({
  async getItemAsync(key){return values.get(key)??null;},
  async setItemAsync(key,value){values.set(key,value);},
 });
 await store.save(accountA,'hide');await store.save(accountB,'show');
 assert.equal(await store.load(accountA),'hide');
 assert.equal(await store.load(accountB),'show');
 assert.equal(values.size,2);
 assert.ok([...values.keys()].every(key=>key.startsWith('activitymap_chat_preview_v1_')));
 assert.ok([...values.values()].every(value=>value==='hide'||value==='show'));
 assert.ok(![...values.values()].some(value=>value.includes('Sensitive')));
});
test('v105 UUID validation blocks invalid accounts before device storage access',async()=>{
 let calls=0;
 const store=new ChatPreviewStore105({
  async getItemAsync(){calls++;return null;},
  async setItemAsync(){calls++;},
 });
 await assert.rejects(()=>store.load('../bad'));
 await assert.rejects(()=>store.save('../bad','hide'));
 assert.equal(calls,0);
});
test('v105 device failures are propagated instead of misreported as successful writes',async()=>{
 const store=new ChatPreviewStore105({
  async getItemAsync(){throw new Error('keychain locked');},
  async setItemAsync(){throw new Error('storage full');},
 });
 await assert.rejects(()=>store.load(accountA),/keychain locked/);
 await assert.rejects(()=>store.save(accountA,'hide'),/storage full/);
});
test('v105 masking never changes authorized conversations or server unread counts',()=>{
 const rows=buildUnifiedChats([group],[direct],['group:'+groupId]);
 assert.deepEqual(rows.map(row=>row.unread),[3,1]);
 assert.ok(rows.find(row=>row.kind==='private').preview.includes('Sensitive'));
 assert.equal(HIDDEN_PREVIEW105,'Message preview hidden');
});
test('v105 hidden search cannot return a chat based solely on concealed text',()=>{
 const rows=buildUnifiedChats([group],[direct],[]);
 const matchingPreview=filterUnifiedChats(rows,'Sensitive','all');
 assert.equal(matchingPreview.length,1);
 assert.deepEqual(filterHiddenPreviewSearch105(matchingPreview,'Sensitive',true),[]);
 assert.equal(filterHiddenPreviewSearch105(matchingPreview,'Sensitive',false).length,1);
 assert.deepEqual(filterHiddenPreviewSearch105(rows,'alex',true).map(r=>r.kind),['private']);
});
test('v105 name search keeps its case-insensitive behavior',()=>{
 const rows=buildUnifiedChats([group],[direct],[]);
 assert.deepEqual(filterHiddenPreviewSearch105(rows,' HIKING ',true).map(r=>r.kind),['group']);
});
test('v105 Pinned, Unread, and Groups continue to work with privacy mode',()=>{
 const rows=sortUnifiedChats103(buildUnifiedChats([group],[direct],['group:'+groupId]),'unread-first');
 assert.equal(filterHiddenPreviewSearch105(filterUnifiedChats(rows,'','pinned'),' ',true).length,1);
 assert.equal(filterHiddenPreviewSearch105(filterUnifiedChats(rows,'','unread'),'',true).length,2);
 assert.deepEqual(filterHiddenPreviewSearch105(
   filterUnifiedChats(rows,'','groups'),'hiking',true).map(r=>r.kind),['group']);
});
test('v105 empty rows and whitespace search do not crash or reorder',()=>{
 assert.deepEqual(filterHiddenPreviewSearch105([],'secret',true),[]);
 const rows=buildUnifiedChats([group],[direct],[]);
 assert.strictEqual(filterHiddenPreviewSearch105(rows,'  ',true),rows);
});
test('v105 invitation and direct preview snippets are fully masked in UI',()=>{
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('row.unreadInvitations>0'));
 assert.ok(panel.includes('{row.unread>0&&<View style={styles.badge}>'));
});
test('v105 private setting loads fail-closed and does not flash across accounts',()=>{
 assert.ok(panel.includes('previewLoadedFor105===accountId'));
 assert.ok(panel.includes('previewPreference105.accountId!==accountId'));
 assert.ok(panel.includes("value:'hide'"));
 assert.ok(panel.includes("previewReady105=previewLoadedFor105===accountId&&!previewLoadError105"));
 assert.ok(panel.includes('setPreviewLoadedFor105(null)'));
 assert.ok(panel.includes('Previews remain hidden.'));
});
test('v105 privacy control available on all folders, accessible, 44pt',()=>{
 assert.ok(panel.includes('Show chat message previews'));
 assert.ok(panel.includes('Hide chat message previews'));
 assert.ok(panel.includes('previewButton105:{minWidth:44,minHeight:44'));
 assert.ok(panel.includes('disabled={!previewReady105} onPress={togglePreviews105}'));
});
test('v105 hidden preview search cannot leak via private preview matching',()=>{
 assert.ok(panel.includes('filterHiddenPreviewSearch105('));
 assert.ok(panel.includes('filterUnifiedChats(sortedRows103,search,folder,archived)'));
 assert.ok(panel.includes('search,previewsHidden105'));
 assert.ok(panel.includes('Search matches chat names only'));
});
test('v105 preference writes are serialized and device failures displayed',()=>{
 assert.ok(panel.includes('previewQueue105.current=previewQueue105.current.catch(()=>{}).then(()=>'));
 assert.ok(panel.includes('previewValue105.current={accountId,value:next};'));
 assert.ok(panel.includes('Chat preview preference was not saved.'));
});
test('v105 is only on-screen masking, not a lock screen or encryption change',()=>{
 // The preference is presentation-only. It never changes server unread or open-chat routes.
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
 assert.ok(panel.includes('const unreadChats=rows.filter(row=>row.unread>0).length;'));
 assert.ok(!privacyModule.includes('fetch('));
 assert.ok(!privacyModule.includes('expo-notifications'));
 assert.ok(!privacyModule.includes('SUPABASE_SERVICE_ROLE'));
});
test('v105 updated TypeScript and TSX parse without syntax diagnostics',()=>{
 for(const [filename,source,kind] of [
  ['chatPreviewPrivacy105.ts',privacyModule,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],filename);
 }
});
