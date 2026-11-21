import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReadTracker, unreadByActivity, unreadCount } from '../unreadTracker.ts';

const user='00000000-0000-0000-0000-000000000001';
const other='00000000-0000-0000-0000-000000000002';
const activity='00000000-0000-0000-0000-000000000003';
const event=(date,id=activity)=>({ id:'00000000-0000-0000-0000-000000000004', activity_id:id, sent_at:date });
function makeStore() {
  const data=new Map();
  return {data,
    getItemAsync:async key=>data.get(key)??null,
    setItemAsync:async(key,value)=>{data.set(key,value);}
  };
}

test('first launch silently baselines old chat history; later incoming messages count',async()=>{
 const store=makeStore(), tracker=new ReadTracker(store);
 const state=await tracker.load(user);
 const old=new Date(Date.parse(state.baseline)-10_000).toISOString();
 const newer=new Date(Date.parse(state.baseline)+10_000).toISOString();
 assert.equal(unreadCount(unreadByActivity([event(old)],state)),0);
 assert.equal(unreadCount(unreadByActivity([event(newer), event(newer)],state)),2);
 assert.ok(!Array.from(store.data.values())[0].includes('content'));
});
test('opening a chat persists its last incoming timestamp across restarts',async()=>{
 const store=makeStore(),tracker=new ReadTracker(store),baseline=await tracker.load(user);
 const stamp=new Date(Date.parse(baseline.baseline)+2000).toISOString();
 const before=unreadByActivity([event(stamp)],baseline);
 assert.equal(before[activity],1);
 const marked=await tracker.markRead(user,activity,stamp);
 assert.equal(unreadCount(unreadByActivity([event(stamp)],marked)),0);
 assert.deepEqual(await new ReadTracker(store).load(user),marked);
});
test('markers cannot move backwards and later events are still unread',async()=>{
 const store=makeStore(),tracker=new ReadTracker(store),baseline=await tracker.load(user);
 const later=new Date(Date.parse(baseline.baseline)+2000).toISOString();
 const newest=new Date(Date.parse(baseline.baseline)+3000).toISOString();
 await tracker.markRead(user,activity,later);
 const backwards=await tracker.markRead(user,activity,baseline.baseline);
 assert.equal(backwards.reads[activity],later);
 assert.equal(unreadByActivity([event(newest)],backwards)[activity],1);
});
test('accounts have separate read state even on the same phone',async()=>{
 const store=makeStore(),tracker=new ReadTracker(store);
 const first=await tracker.load(user),second=await tracker.load(other);
 const stamp=new Date(Math.max(Date.parse(first.baseline),Date.parse(second.baseline))+3000).toISOString();
 await tracker.markRead(user,activity,stamp);
 assert.equal(unreadCount(unreadByActivity([event(stamp)],await tracker.load(user))),0);
 assert.equal(unreadCount(unreadByActivity([event(stamp)],await tracker.load(other))),1);
});
test('serialized writes do not lose a read mark when chats are opened quickly',async()=>{
 const store=makeStore(),tracker=new ReadTracker(store),baseline=await tracker.load(user);
 const stamp=new Date(Date.parse(baseline.baseline)+2000).toISOString();
 const second='00000000-0000-0000-0000-000000000005';
 await Promise.all([tracker.markRead(user,activity,stamp),tracker.markRead(user,second,stamp)]);
 const state=await tracker.load(user);
 assert.equal(state.reads[activity],stamp); assert.equal(state.reads[second],stamp);
});
test('unknown/corrupt metadata is discarded without trusting a different account',async()=>{
 const store=makeStore(),tracker=new ReadTracker(store);
 await store.setItemAsync('activitymap.read.v1.'+user,'{bad');
 assert.deepEqual((await tracker.load(user)).reads,{});
 await assert.rejects(tracker.load('not-an-id'),/Invalid account/);
 await assert.rejects(tracker.markRead(user,'wrong','invalid'),/Invalid message marker/);
});
