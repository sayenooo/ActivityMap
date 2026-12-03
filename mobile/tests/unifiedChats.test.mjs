import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildUnifiedChats,filterUnifiedChats,normalizePins,togglePinned,PinnedChatStore,MAX_PINNED_CHATS} from '../unifiedChats.ts';

const groupId='11111111-1111-4111-8111-111111111111';
const privateId='22222222-2222-4222-8222-222222222222';
const accountA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const accountB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const g={activity:{id:groupId,title:'Hiking Club',start_at:'2026-12-02T09:00:00Z',
  end_at:'2026-12-02T11:00:00Z',status:'ACTIVE'},role:'Joined',unread:3,
  lastIncomingAt:'2026-11-16T13:00:00Z'};
const d={user_id:privateId,display_name:'Sam',last_message:'See you there',
  last_sent_at:'2026-11-16T14:00:00Z',unread_count:1};
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('unifies groups and direct conversations by real message recency',()=>{
 const rows=buildUnifiedChats([g],[d],[]);
 assert.deepEqual(rows.map(r=>r.key),['private:'+privateId,'group:'+groupId]);
 assert.deepEqual(rows.map(r=>r.unread),[1,3]);
 assert.equal(rows[0].preview,'See you there');
 assert.equal(rows[1].kind,'group');
 assert.ok(!rows[1].preview.includes('See you there'),
   'group list never invents a message preview');
});

test('pin ordering is account preference, not message or group visibility',()=>{
 const rows=buildUnifiedChats([g],[d],['group:'+groupId]);
 assert.deepEqual(rows.map(r=>r.key),['group:'+groupId,'private:'+privateId]);
 assert.equal(rows[0].pinned,true);
 assert.equal(rows[1].pinned,false);
 assert.deepEqual(buildUnifiedChats([],[d],['group:'+groupId]).map(r=>r.key),
   ['private:'+privateId], 'stale pin must never manufacture an inaccessible chat');
});

test('unified local search works on titles and private previews, with five folders',()=>{
 const rows=buildUnifiedChats([g],[d],[]);
 assert.deepEqual(filterUnifiedChats(rows,'hik','all').map(r=>r.kind),['group']);
 assert.deepEqual(filterUnifiedChats(rows,'see you','all').map(r=>r.kind),['private']);
 assert.deepEqual(filterUnifiedChats(rows,'','groups').map(r=>r.kind),['group']);
 assert.deepEqual(filterUnifiedChats(rows,'','private').map(r=>r.kind),['private']);
 assert.equal(filterUnifiedChats(rows,'','unread').length,2);
 assert.equal(filterUnifiedChats(rows,'nonexistent','all').length,0);
 assert.deepEqual(filterUnifiedChats(rows,'','archived'),[]);
});

test('unread is authoritative and malicious or malformed rows cannot forge inbox',()=>{
 const rows=buildUnifiedChats([g],[{...d,unread_count:-4}],[]);
 assert.equal(rows.length,1);
 const zero=buildUnifiedChats([{...g,unread:0}],[{...d,unread_count:0}],[]);
 assert.deepEqual(filterUnifiedChats(zero,'','unread'),[]);
 assert.equal(buildUnifiedChats([],[],[]).length,0);
});

test('pin keys are strictly UUID scoped, unique, and capped',()=>{
 const key='private:'+privateId;
 assert.deepEqual(normalizePins([key,key,'group:../bad',{},null]),[key]);
 assert.deepEqual(togglePinned([],key),[key]);
 assert.deepEqual(togglePinned([key],key),[]);
 assert.deepEqual(togglePinned([], 'group:bad'),[]);
 assert.equal(normalizePins(Array(100).fill(key)).length,1);
 const all=Array.from({length:MAX_PINNED_CHATS},(_,i)=>
   'group:'+i.toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111');
 assert.deepEqual(togglePinned(all,key),all);
});

test('SecureStore persistence isolates accounts and never stores message text',async()=>{
 const data=new Map();
 const adapter={
   async getItemAsync(key){return data.get(key)??null;},
   async setItemAsync(key,value){data.set(key,value);}
 };
 const vault=new PinnedChatStore(adapter);
 const pin='group:'+groupId;
 await vault.save(accountA,[pin,'junk']);
 await vault.save(accountB,['private:'+privateId]);
 assert.deepEqual(await vault.load(accountA),[pin]);
 assert.deepEqual(await vault.load(accountB),['private:'+privateId]);
 assert.ok([...data.values()].every(text=>!text.includes('See you there')));
 data.set('activitymap_pins_v1_'+accountA.replace(/-/g,''),'not-json');
 assert.deepEqual(await vault.load(accountA),[]);
 await assert.rejects(()=>vault.load('someone_else'));
});

test('phone-first UI uses one list with all folders, safe pin controls and original routes',()=>{
 const panel=read('../UnifiedChatsPanel.tsx');
 const app=read('../App.tsx');
 assert.ok(panel.includes("value:'all'")&&panel.includes("value:'unread'"));
 assert.ok(panel.includes("value:'groups'")&&panel.includes("value:'private'"));
 assert.ok(panel.includes("value:'archived'"));
 assert.ok(panel.includes('accessibilityLabel="Search all conversations"'));
 assert.ok(panel.includes("onLongPress={()=>showActions(row)}"));
 assert.ok(panel.includes('onPress={()=>showActions(row)}'));
 assert.ok(panel.includes('inboxActionLabel263(row.title,row.pinned,archivedSet.has(row.key))'));
 assert.ok(panel.includes("isArchived?'Unarchive chat':'Archive chat'"));
 assert.ok(panel.includes('setPinsLoaded(false)'));
 assert.ok(panel.includes('saveQueue.current=saveQueue.current.catch'));
 assert.ok(panel.includes("row.kind==='group'"));
 assert.ok(app.includes('onOpenGroup={openChatFromInbox}'));
 assert.ok(app.includes('onOpenPrivate={peer => {profileChatOrigin329.current=null;setDirectPeer(peer);}}'));
 assert.ok(!panel.includes('/me/direct-messages'));
 assert.ok(!panel.includes('SUPABASE_SERVICE_ROLE'));
});

test('Node 22 strip-only runner can import the unified inbox helper without parameter properties',()=>{
 const helper=read('../unifiedChats.ts');
 assert.ok(!helper.includes('constructor(private readonly'));
});
