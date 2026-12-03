import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MutedChatStore,MAX_MUTED_CHATS,normalizeMuted,toggleMuted,isMuted,
 unmutedGroupCount,firstUnmutedGroup,unmutedPrivateCount,firstUnmutedPrivate} from '../muteChats.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group='11111111-1111-4111-8111-111111111111';
const friend='22222222-2222-4222-8222-222222222222';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

test('mute keys reject junk, duplicate entries and overlarge SecureStore writes',()=>{
 const g='group:'+group,d='private:'+friend;
 assert.deepEqual(normalizeMuted([g,g,d,'group:../bad','admin:'+group,{},null]),[g,d]);
 assert.deepEqual(normalizeMuted('not an array'),[]);
 assert.deepEqual(toggleMuted([],g),[g]);
 assert.deepEqual(toggleMuted([g],g),[]);
 assert.deepEqual(toggleMuted([], 'group:bad'),[]);
 assert.equal(MAX_MUTED_CHATS,32);
 const keys=Array.from({length:MAX_MUTED_CHATS},(_,i)=>
   'group:'+i.toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111');
 assert.deepEqual(toggleMuted(keys,d),keys);
 assert.equal(normalizeMuted(keys.concat(d)).length,32);
});

test('only unmuted chats generate banners, but real unread values are untouched',()=>{
 const counts={[group]:3,[friend]:7}, m=['group:'+group];
 assert.equal(unmutedGroupCount(counts,m),7);
 assert.equal(firstUnmutedGroup(counts,m),friend);
 assert.equal(isMuted(m,'group',group),true);
 assert.equal(firstUnmutedGroup(counts,['group:'+group,'group:'+friend]),undefined);
 assert.equal(unmutedGroupCount(counts,['group:'+group,'group:'+friend]),0);
 assert.deepEqual(counts,{[group]:3,[friend]:7});
 const contacts=[{user_id:friend,unread_count:4},{user_id:group,unread_count:6}];
 assert.equal(unmutedPrivateCount(contacts,['private:'+friend]),6);
 assert.equal(firstUnmutedPrivate(contacts,['private:'+friend])?.user_id,group);
 assert.equal(unmutedPrivateCount(contacts,['private:'+group,'private:'+friend]),0);
 assert.equal(firstUnmutedPrivate(contacts,['private:'+group,'private:'+friend]),undefined);
 assert.deepEqual(contacts,[{user_id:friend,unread_count:4},{user_id:group,unread_count:6}]);
});

test('muted preferences are isolated by user account and never store message text',async()=>{
 const map=new Map();
 const adapter={async getItemAsync(k){return map.get(k)??null;},
   async setItemAsync(k,v){map.set(k,v);}};
 const store=new MutedChatStore(adapter);
 await store.save(a,['group:'+group,'not a UUID']);
 await store.save(b,['private:'+friend]);
 assert.deepEqual(await store.load(a),['group:'+group]);
 assert.deepEqual(await store.load(b),['private:'+friend]);
 assert.equal(map.size,2);
 assert.ok([...map.values()].every(t=>!t.includes('private message content')));
 for(const item of map.values())assert.ok(item.length<2048);
 map.set('activitymap_mutes_v1_'+a.replace(/-/g,''),'invalid JSON');
 assert.deepEqual(await store.load(a),[]);
 await assert.rejects(()=>store.load('wrong'));
});

test('mute actions are separate from archive, preserve badge counts and show 🔕 indicator',()=>{
 const panel=read('../UnifiedChatsPanel.tsx');
 const app=read('../App.tsx');
 assert.ok(panel.includes('Mute in-app alerts'));
 assert.ok(panel.includes('Unmute alerts'));
 assert.ok(panel.includes('onToggleMute(row.key)'));
 assert.ok(panel.includes('mutedSet.has(row.key)'));
 assert.ok(panel.includes('🔕'));
 assert.ok(panel.includes("accessibilityLabel=\"Chat alerts muted\""));
 assert.ok(panel.includes("value:'archived',label:'Archived'"));
 assert.ok(app.includes('const combinedUnread = allUnread + directUnread;'));
 assert.ok(app.includes('joinedUnread={joinedUnread} organizerUnread={organizerUnread} totalUnread={combinedUnread}'));
 assert.ok(app.includes('const bannerGroupUnread = muteReady ? unmutedGroupCount(unreadCounts,mutedKeys) : 0;'));
 assert.ok(app.includes('const bannerDirectUnread = muteReady ? unmutedPrivateCount(directInboxRows,mutedKeys) : 0;'));
 assert.ok(app.includes('firstUnmutedGroup(unreadCounts,mutedKeys)'));
 assert.ok(app.includes('firstUnmutedPrivate(directInboxRows,mutedKeys)'));
});

test('switching accounts clears mute state until owner-specific SecureStore load finishes',()=>{
 const app=read('../App.tsx');
 assert.ok(app.includes('setMuteLoaded(false);setMuteForAccount(null);'));
 assert.ok(app.includes('muteRef.current=[];setMutedKeys([])'));
 assert.ok(app.includes('setMuteForAccount(userId)'));
 assert.ok(app.includes('const muteReady=muteLoaded&&muteForAccount===userId;'));
 assert.ok(app.includes('mutedKeys={muteReady?mutedKeys:[]} mutedLoaded={muteReady}'));
 assert.ok(app.includes('muteStore.current.save(account,next)'));
 assert.ok(app.includes('if(muteAccountRef.current===account)'));
 assert.ok(app.includes('muteAccountRef.current=userId??null'));
 assert.ok(!app.includes('/me/mute-chats'));
});
test('Windows launcher validates Chats 15.0 before showing a QR code',()=>{
 const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
 assert.ok(launcher.includes("$expectedInboxMarker = 'v15.0'"));
 assert.ok(launcher.includes('STALE ACTIVITYMAP CHATS'));
});
