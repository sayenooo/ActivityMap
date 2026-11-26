import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FriendActionGate317,friendActionAllowed317} from '../friendActionGate317.ts';
test('v317 synchronous gate prevents duplicate presses',()=>{
 const gate=new FriendActionGate317(),first=gate.acquire();
 assert.ok(first);assert.equal(gate.acquire(),null);assert.equal(gate.busy(),true);
 assert.equal(gate.release(first),true);assert.ok(gate.acquire());
});
test('v317 old completion cannot release a new session mutation',()=>{
 const gate=new FriendActionGate317(),old=gate.acquire();
 gate.invalidate();const next=gate.acquire();
 assert.equal(gate.owns(old),false);assert.equal(gate.release(old),false);
 assert.equal(gate.owns(next),true);assert.equal(gate.release(next),true);
});
test('v317 request actions require matching current relationship',()=>{
 for(const action of ['accept','decline']) {
  assert.equal(friendActionAllowed317(action,'incoming',false,true,true),true);
  assert.equal(friendActionAllowed317(action,'outgoing',false,true,true),false);
 }
 assert.equal(friendActionAllowed317('remove','friends',false,true,true),true);
 assert.equal(friendActionAllowed317('cancel','outgoing',false,true,true),true);
 assert.equal(friendActionAllowed317('send',null,false,true,true),false);
});
test('v317 blocking and unblocking reject stale or unverified rows',()=>{
 assert.equal(friendActionAllowed317('block','friends',false,true,false),true);
 assert.equal(friendActionAllowed317('block',null,false,true,true),false);
 assert.equal(friendActionAllowed317('remove','friends',true,true,true),false);
 assert.equal(friendActionAllowed317('accept','incoming',false,false,true),false);
 assert.equal(friendActionAllowed317('unblock',null,true,false,true),true);
 assert.equal(friendActionAllowed317('unblock',null,true,false,false),false);
 assert.equal(friendActionAllowed317('unblock',null,false,true,true),false);
});
