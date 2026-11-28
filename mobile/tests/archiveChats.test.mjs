import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 ArchivedChatStore,buildUnifiedChats,filterUnifiedChats,
 MAX_ARCHIVED_CHATS,normalizeArchives,toggleArchived
} from '../unifiedChats.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const groupId='11111111-1111-4111-8111-111111111111';
const peerId='22222222-2222-4222-8222-222222222222';
const accountA='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const accountB='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const g={activity:{id:groupId,title:'Study group',start_at:'2026-12-01T10:00:00Z',
 end_at:'2026-12-01T11:00:00Z',status:'ACTIVE'},role:'Joined',
 unread:3,lastIncomingAt:'2026-11-17T09:00:00Z'};
const d={user_id:peerId,display_name:'Friend',
 last_message:'hello!',last_sent_at:'2026-11-17T10:00:00Z',unread_count:1};

test('valid archive keys accept only group/private UUIDs, dedupe and cap safely',()=>{
 const groupKey='group:'+groupId, privateKey='private:'+peerId;
 assert.deepEqual(normalizeArchives([groupKey,groupKey,privateKey,'bad','group:../../../etc',{},null]),
   [groupKey,privateKey]);
 assert.deepEqual(toggleArchived([],groupKey),[groupKey]);
 assert.deepEqual(toggleArchived([groupKey],groupKey),[]);
 assert.deepEqual(toggleArchived([], 'group:invalid'),[]);
 const full=Array.from({length:MAX_ARCHIVED_CHATS},(_,i)=>
   'group:'+i.toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111');
 assert.equal(MAX_ARCHIVED_CHATS,32);
 assert.equal(normalizeArchives(full.concat([groupKey])).length,MAX_ARCHIVED_CHATS);
 assert.deepEqual(toggleArchived(full,privateKey),full);
});

test('archive hides only from normal folders; Archived shows the same authoritative rows',()=>{
 const rows=buildUnifiedChats([g],[d],[]);
 const archived=['group:'+groupId];
 assert.deepEqual(filterUnifiedChats(rows,'','all',archived).map(x=>x.key),['private:'+peerId]);
 assert.deepEqual(filterUnifiedChats(rows,'','unread',archived).map(x=>x.key),['private:'+peerId]);
 assert.deepEqual(filterUnifiedChats(rows,'','groups',archived),[]);
 assert.deepEqual(filterUnifiedChats(rows,'','private',archived).map(x=>x.key),['private:'+peerId]);
 assert.deepEqual(filterUnifiedChats(rows,'','archived',archived).map(x=>x.key),['group:'+groupId]);
 assert.deepEqual(filterUnifiedChats(rows,'study','archived',archived).map(x=>x.key),['group:'+groupId]);
 assert.deepEqual(filterUnifiedChats(rows,'absent','archived',archived),[]);
 assert.deepEqual(filterUnifiedChats(rows,'','all',[]).map(x=>x.key),
   ['private:'+peerId,'group:'+groupId]);
 assert.deepEqual(filterUnifiedChats(buildUnifiedChats([],[d],[]),'','archived',archived),[]);
 // UI archiving must not mutate source unread counts or private previews.
 assert.equal(rows.find(x=>x.key==='group:'+groupId).unread,3);
});

test('local SecureStore archived-chat keys remain separate for each account',async()=>{
 const data=new Map();
 const adapter={
  async getItemAsync(key){return data.get(key)??null;},
  async setItemAsync(key,value){data.set(key,value);}
 };
 const store=new ArchivedChatStore(adapter);
 await store.save(accountA,['group:'+groupId,'junk']);
 await store.save(accountB,['private:'+peerId]);
 assert.deepEqual(await store.load(accountA),['group:'+groupId]);
 assert.deepEqual(await store.load(accountB),['private:'+peerId]);
 assert.equal(data.size,2);
 assert.ok([...data.values()].every(text=>!text.includes('hello!')));
 for(const v of data.values())assert.ok(v.length<2048);
 data.set('activitymap_archive_v1_'+accountA.replace(/-/g,''),'corrupted JSON');
 assert.deepEqual(await store.load(accountA),[]);
 await assert.rejects(()=>store.load('invalid-account'));
});

test('archive controls are not destructive, do not alter backend permissions or unread badge',()=>{
 const panel=read('../UnifiedChatsPanel.tsx');
 assert.ok(panel.includes("value:'archived',label:'Archived'"));
 assert.ok(panel.includes("isArchived?'Unarchive chat':'Archive chat'"));
 assert.ok(panel.includes('toggleArchived(previous,row.key)'));
 assert.ok(panel.includes('archiveStore.save(accountId,next)'));
 assert.ok(panel.includes('setArchivedLoaded(false)'));
 assert.ok(panel.includes('const unreadChats=rows.filter(row=>row.unread>0).length'));
 assert.ok(panel.includes('const activeUnread=activeRows.filter(row=>row.unread>0).length'));
 assert.ok(panel.includes('onPress={()=>showActions(row)}'));
 assert.ok(panel.includes('inboxActionLabel263(row.title,row.pinned,archivedSet.has(row.key))'));
 assert.ok(panel.includes("{text:isArchived?'Unarchive chat':'Archive chat',"));
 assert.ok(panel.includes('archiveStore.save(accountId,next)'));
 assert.ok(!panel.includes('delete_message'));
 assert.ok(!panel.includes('block_user'));
});

test('iPhone launcher verifies the Archived folder source before showing Expo QR',()=>{
 const script=read('../../scripts/start_mobile_demo_windows.ps1');
 assert.ok(script.includes("$expectedInboxMarker = 'v15.0'"));
 assert.ok(script.includes("UnifiedChatsPanel.tsx"));
 assert.ok(script.includes("STALE ACTIVITYMAP CHATS"));
 assert.ok(script.indexOf('STALE ACTIVITYMAP CHATS')<script.indexOf('npm run typecheck'));
});
