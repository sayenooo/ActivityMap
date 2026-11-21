import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validDirectMessage,validDirectInbox,mergeDirectMessages,directUnreadTotal,filterDirectInbox} from '../directMessages.ts';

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

test('direct unread counts come only from validated server rows',()=>{
 const rows=[
  {user_id:'a',display_name:'Alexa',last_message:'Hello there',last_sent_at:'2026-11-17T00:00:00Z',unread_count:3},
  {user_id:'b',display_name:'Ben',last_message:'See you',last_sent_at:'2026-11-17T00:01:00Z',unread_count:0},
  {user_id:'c',display_name:'Carol',last_message:'Later',last_sent_at:'2026-11-17T00:02:00Z',unread_count:1000},
 ];
 assert.equal(directUnreadTotal(rows),1002);
 assert.equal(directUnreadTotal([]),0);
 assert.equal(directUnreadTotal([rows[0],{...rows[1],unread_count:-3}]),3);
});

test('local DM search and unread filter do not change original server order',()=>{
 const rows=[
  {user_id:'a',display_name:'Alexa',last_message:'Hiking soon',last_sent_at:'2026-11-17T00:00:00Z',unread_count:3},
  {user_id:'b',display_name:'Ben',last_message:'Coffee time',last_sent_at:'2026-11-17T00:01:00Z',unread_count:0},
  {user_id:'c',display_name:'Carol',last_message:'Hiking trail',last_sent_at:'2026-11-17T00:02:00Z',unread_count:1},
 ];
 assert.deepEqual(filterDirectInbox(rows,' hiking ',false).map(x=>x.user_id),['a','c']);
 assert.deepEqual(filterDirectInbox(rows,'COFFEE',true),[]);
 assert.deepEqual(filterDirectInbox(rows,'',true).map(x=>x.user_id),['a','c']);
 assert.deepEqual(filterDirectInbox(rows,'',false).map(x=>x.user_id),['a','b','c']);
 assert.equal(rows.length,3,'filtering should never mutate the original inbox');
});
