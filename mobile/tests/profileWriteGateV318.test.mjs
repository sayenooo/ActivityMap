import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProfileWriteGate318} from '../profileWriteGate318.ts';
import {ExploreReadEpoch312} from '../exploreRefresh312.ts';
test('v318 bio, privacy, upload and delete share one mutation owner',()=>{
 const gate=new ProfileWriteGate318(),first=gate.acquire(1);
 assert.ok(first);
 for(const action of ['bio','privacy','upload','delete'])assert.equal(gate.acquire(1),null,action);
 assert.equal(gate.release(first),true);assert.ok(gate.acquire(1));
});
test('v318 a switched account is independent of an old mutation',()=>{
 const gate=new ProfileWriteGate318(),old=gate.acquire(1),next=gate.acquire(2);
 assert.ok(old&&next);assert.equal(gate.owns(old),false);
 assert.equal(gate.release(old),false);assert.equal(gate.owns(next),true);
});
test('v318 unmount invalidates native picker completion',()=>{
 const gate=new ProfileWriteGate318(),picker=gate.acquire(0);assert.ok(picker);
 gate.invalidate();assert.equal(gate.owns(picker),false);
 const next=gate.acquire(0);assert.ok(next);assert.equal(gate.release(picker),false);
 assert.equal(gate.owns(next),true);
});
test('v318 a pre-write profile load cannot overwrite a confirmed update',()=>{
 const clock=new ExploreReadEpoch312(),old=clock.begin();clock.begin();
 assert.equal(clock.isCurrent(old),false);
 assert.equal(clock.isCurrent(clock.begin()),true);
});
