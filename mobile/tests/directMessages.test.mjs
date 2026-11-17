import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validDirectMessage,validDirectInbox,mergeDirectMessages} from '../directMessages.ts';

test('direct message validation rejects spoofed/malformed payloads',()=>{
 const row={id:'m1',sender_id:'user1',content:'hello',sent_at:'2026-11-17T00:00:00Z'};
 assert.equal(validDirectMessage(row),true);
 for(const bad of [null,{},[],{...row,id:''},{...row,sender_id:null},
   {...row,content:''},{...row,sent_at:4}])assert.equal(validDirectMessage(bad),false);
});

test('inbox rows require a valid integer unread count',()=>{
 const row={user_id:'peer',display_name:'Friend',last_message:'hello',
   last_sent_at:'2026-11-17T00:00:00Z',unread_count:2};
 assert.equal(validDirectInbox(row),true);
 for(const bad of [null,{...row,unread_count:-1},
   {...row,unread_count:1.5},{...row,unread_count:'2'},
   {...row,user_id:''},{...row,display_name:null}])
   assert.equal(validDirectInbox(bad),false);
});

test('direct conversation merges network replies by stable message id',()=>{
 const a={id:'a',sender_id:'u',content:'hi',sent_at:'2026-11-17T00:00:00Z',read_at:null};
 const b={id:'b',sender_id:'p',content:'hello',sent_at:'2026-11-17T00:00:01Z',read_at:null};
 const merged=mergeDirectMessages([b,a],[a,{...b,read_at:'2026-11-17T00:00:02Z'}]);
 assert.deepEqual(merged.map(r=>r.id),['a','b']);
 assert.equal(merged[1].read_at,'2026-11-17T00:00:02Z');
});
