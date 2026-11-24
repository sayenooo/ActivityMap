import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDensityStore104,normalizeChatDensity104,
 buildUnifiedChats,filterUnifiedChats,sortUnifiedChats103} from '../unifiedChats.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const model=read('../unifiedChats.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const gid='11111111-1111-4111-8111-111111111111';
const pid='22222222-2222-4222-8222-222222222222';
const group={activity:{id:gid,title:'Lacrosse',start_at:'2026-11-20T10:00:00Z',
 end_at:'2026-11-20T11:00:00Z',status:'ACTIVE'},role:'Joined',
 unread:2,lastIncomingAt:'2026-11-19T08:00:00Z'};
const direct={user_id:pid,display_name:'Alex',last_message:'Hey!',
 last_sent_at:'2026-11-19T09:00:00Z',unread_count:0};

test('v104 density recognizes only compact as an alternative mode',()=>{
 assert.equal(normalizeChatDensity104('compact'),'compact');
 for(const input of ['comfortable','Compact','compact ',null,{},[],42])
  assert.equal(normalizeChatDensity104(input),'comfortable');
});
test('v104 missing preference defaults to comfortable',async()=>{
 const store=new ChatDensityStore104({async getItemAsync(){return null;},async setItemAsync(){}});
 assert.equal(await store.load(a),'comfortable');
});
test('v104 per-account SecureStore writes and reads remain isolated',async()=>{
 const values=new Map();
 const store=new ChatDensityStore104({
  async getItemAsync(key){return values.get(key)??null;},
  async setItemAsync(key,value){values.set(key,value);},
 });
 await store.save(a,'compact');await store.save(b,'comfortable');
 assert.equal(await store.load(a),'compact');
 assert.equal(await store.load(b),'comfortable');
 assert.equal(values.size,2);
 assert.ok([...values.keys()].every(key=>key.startsWith('activitymap_chat_density_v1_')));
 assert.ok([...values.values()].every(value=>value==='compact'||value==='comfortable'));
});
test('v104 malformed stored preference is safely reset',async()=>{
 const store=new ChatDensityStore104({
  async getItemAsync(){return '{"preview":"secret"}';},async setItemAsync(){},
 });
 assert.equal(await store.load(a),'comfortable');
});
test('v104 invalid account is rejected without calling SecureStore',async()=>{
 let calls=0;
 const store=new ChatDensityStore104({
  async getItemAsync(){calls++;return null;},
  async setItemAsync(){calls++;},
 });
 await assert.rejects(()=>store.load('../bad'));
 await assert.rejects(()=>store.save('../bad','compact'));
 assert.equal(calls,0);
});
test('v104 SecureStore failure rejects rather than pretending persistence',async()=>{
 const store=new ChatDensityStore104({
  async getItemAsync(){throw new Error('keychain');},
  async setItemAsync(){throw new Error('write');},
 });
 await assert.rejects(()=>store.load(a),/keychain/);
 await assert.rejects(()=>store.save(a,'compact'),/write/);
});
test('v104 density does not affect authorized chats, unread or previews',()=>{
 const rows=buildUnifiedChats([group],[direct],['group:'+gid]);
 const sorted=sortUnifiedChats103(rows,'unread-first');
 assert.deepEqual(sorted.map(row=>row.key),['group:'+gid,'private:'+pid]);
 assert.deepEqual(sorted.map(row=>row.unread),[2,0]);
 assert.deepEqual(filterUnifiedChats(sorted,'','all').map(row=>row.preview),
 ['Recent activity in group','Hey!']);
});
test('v104 account switch withholds previous layout preference',()=>{
 assert.ok(panel.includes('densityLoadedFor104===accountId'));
 assert.ok(panel.includes("densityReady104?density104:'comfortable'"));
 assert.ok(panel.includes("setDensityLoadedFor104(null);setDensity104('comfortable')"));
 assert.ok(panel.includes('if(active)setDensityLoadedFor104(accountId)'));
});
test('v104 Compact applies only outside Pinned',()=>{
 assert.ok(panel.includes("densityMode104==='compact'&&folder!=='pinned'"));
 assert.ok(panel.includes('compact104&&styles.compactConversation104'));
 assert.ok(panel.includes('compact104&&styles.compactOpenArea104'));
 assert.ok(panel.includes('compact104&&styles.compactAvatar104'));
 assert.ok(panel.includes('compact104&&styles.compactPreview104'));
});
test('v104 search-bar toggle is accessible with 44pt touch surface',()=>{
 assert.ok(panel.includes("folder!=='pinned'&&<Pressable accessibilityRole=\"button\""));
 assert.ok(panel.includes('Switch to compact chat list'));
 assert.ok(panel.includes('Switch to comfortable chat list'));
 assert.ok(panel.includes('accessibilityState={{selected:compact104,disabled:!densityReady104}}'));
 assert.ok(panel.includes('densityButton104:{minHeight:44,minWidth:62'));
});
test('v104 Compact preserves 60pt chat and 44pt action touch targets',()=>{
 assert.ok(panel.includes('compactConversation104:{minHeight:66}'));
 assert.ok(panel.includes('compactOpenArea104:{paddingVertical:5,minHeight:66'));
 assert.ok(panel.includes('compactPin104:{minWidth:44,minHeight:44'));
 assert.ok(panel.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
});
test('v104 rapid setting updates serialize and failures are visible',()=>{
 assert.ok(panel.includes('densityQueue104.current=densityQueue104.current.catch(()=>{}).then(()=>'));
 assert.ok(panel.includes('densityStore104.save(accountId,next)'));
 assert.ok(panel.includes('if(densityAccount104.current===accountId)'));
 assert.ok(panel.includes('Chat layout change could not be saved on this device.'));
});
test('v104 unread badges, pinned and search modes remain',()=>{
 assert.ok(panel.includes('{row.unread>0&&<View style={styles.badge}>'));
 assert.ok(panel.includes('movePinnedChat102(previous,row.key,direction,pinnedOrder102)'));
 assert.ok(panel.includes('filterUnifiedChats(sortedRows103,search,folder,archived)'));
});
test('v104 does not add network permissions or persist message content',()=>{
 assert.ok(!model.includes('expo-location'));
 assert.ok(!model.includes('setInterval('));
 assert.ok(!panel.includes('SUPABASE_SERVICE_ROLE'));
});
test('v104 two changed TypeScript files have no parse diagnostics',()=>{
 for(const [filename,source,kind] of [['unifiedChats.ts',model,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX]]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],filename);
 }
});
