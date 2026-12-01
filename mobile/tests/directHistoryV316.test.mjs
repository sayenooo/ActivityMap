import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ExploreReadEpoch312} from '../exploreRefresh312.ts';
test('v316 a pre-write read cannot roll back a confirmed send/edit/delete/reaction',()=>{
 for(const action of ['send','edit','delete','reaction']){
  const history=new ExploreReadEpoch312(),old=history.begin();
  history.begin();
  assert.equal(history.isCurrent(old),false,action);
  assert.equal(history.isCurrent(history.begin()),true,action);
 }
});
test('v316 sequential mutations keep all older reads invalidated',()=>{
 const history=new ExploreReadEpoch312(),old=history.begin();
 history.begin();
 const mid=history.begin();
 history.begin();
 assert.equal(history.isCurrent(old),false);
 assert.equal(history.isCurrent(mid),false);
 assert.equal(history.isCurrent(history.begin()),true);
});
test('v316 history rejects stale successful reads before applying rows or read receipts',()=>{
 const src=readFileSync(new URL('../DirectChatPanel.tsx',import.meta.url),'utf8');
 const load=src.slice(src.indexOf('async function load(){'),src.indexOf('async function send(){'));
 assert.ok(load.includes('const historyTicket316=directHistory316.current.begin()'));
 const guard=load.indexOf('!directHistory316.current.isCurrent(historyTicket316)');
 assert.ok(guard>load.indexOf('await api<unknown>'));
 assert.ok(guard<load.indexOf('setMessages(before=>reconcileDirectPoll133'));
 assert.ok(guard<load.indexOf('/read`'));
 assert.ok(load.includes("if(!Array.isArray(data))throw Error('Invalid private messages response')"));
});
test('v316 confirmed mutation branches invalidate earlier history before applying ACKs',()=>{
 const src=readFileSync(new URL('../DirectChatPanel.tsx',import.meta.url),'utf8');
 for(const [start,end,apply] of [
  ['async function send(){','async function editOwnMessage(){','setMessages(old=>mergeDirectMessages'],
  ['async function editOwnMessage(){','async function reactToDirectMessage(','const ack288='],
  ['async function reactToDirectMessage(','// v150:','setMessages(rows=>rows.map'],
  ['function deleteOwnMessage(','// v161:','setMessages(before=>before.some']
 ]){
  const block=src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
  const barrier=block.indexOf('directHistory316.current.begin()');
  assert.ok(barrier>block.indexOf('api<'),start);
  assert.ok(block.indexOf(apply)>barrier,start);
 }
});
