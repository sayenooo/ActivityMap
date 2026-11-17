import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isFriendStatus, isFriendEntry, friendActions, friendGroups, friendActionLabel, friendStatusCopy } from '../friends.ts';

test('friend statuses reject arbitrary server values',()=>{
 for(const status of ['none','incoming','outgoing','friends','blocked']) assert.equal(isFriendStatus(status),true);
 for(const status of ['accepted','admin','',null,undefined]) assert.equal(isFriendStatus(status),false);
});

test('a request never creates a friendship until the recipient explicitly accepts',()=>{
 assert.deepEqual(friendActions('none'),['send']);
 assert.deepEqual(friendActions('blocked'),[]);
 assert.match(friendStatusCopy('blocked'),/blocked this member/);
 assert.deepEqual(friendActions('outgoing'),['cancel']);
 assert.deepEqual(friendActions('incoming'),['accept','decline']);
 assert.deepEqual(friendActions('friends'),['remove']);
 assert.equal(friendActionLabel('send'),'+ Add friend');
 assert.equal(friendActionLabel('accept'),'Accept');
 assert.equal(friendActionLabel('remove'),'Remove friend');
 assert.match(friendStatusCopy('outgoing'),/request sent/);
 assert.match(friendStatusCopy('incoming'),/sent you/);
});

test('friends, incoming and outgoing are distinct and never guessed',()=>{
 const rows=[
   {user_id:'1',display_name:'A',status:'friends',updated_at:'2026-11-17T00:00:00Z'},
   {user_id:'2',display_name:'B',status:'incoming',updated_at:'2026-11-17T00:00:00Z'},
   {user_id:'3',display_name:'C',status:'outgoing',updated_at:'2026-11-17T00:00:00Z'},
 ];
 const data=friendGroups(rows);
 assert.deepEqual(data.friends.map(r=>r.user_id),['1']);
 assert.deepEqual(data.incoming.map(r=>r.user_id),['2']);
 assert.deepEqual(data.outgoing.map(r=>r.user_id),['3']);
 assert.deepEqual(friendGroups([]),{friends:[],incoming:[],outgoing:[]});
});

test('friend list accepts only valid relationship rows from the network',()=>{
 const good={user_id:'peer-id',display_name:'Alex',status:'friends',
   updated_at:'2026-11-17T00:00:00Z'};
 assert.equal(isFriendEntry(good),true);
 assert.equal(isFriendEntry({...good,status:'incoming'}),true);
 assert.equal(isFriendEntry({...good,status:'outgoing'}),true);
 for(const bad of [null,undefined,'friend',{},[],{...good,status:'none'},
   {...good,status:'blocked'},{...good,user_id:null},
   {...good,display_name:23},{...good,updated_at:null}]) {
   assert.equal(isFriendEntry(bad),false);
 }
});
