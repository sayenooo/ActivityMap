import {test} from 'node:test';
import assert from 'node:assert/strict';
import {messagePopoverPosition180} from '../messagePopoverPosition180.ts';

test('v180 context menu opens directly below a high long press when room exists',()=>{
  const p=messagePopoverPosition180({x:66,y:120},390,844,270);
  assert.equal(p.top,132);
  assert.equal(p.width,304);
  assert.ok(p.left>=12);
});
test('v180 context menu flips above a bubble near the keyboard or screen bottom',()=>{
  const p=messagePopoverPosition180({x:346,y:748},390,844,300);
  assert.equal(p.top,436);
  assert.ok(p.left+p.width<=378);
});
test('v180 context menu is clamped on narrow phones, landscape and extreme touches',()=>{
  for(const [w,h] of [[320,568],[375,667],[390,844],[667,320],[240,280]]){
    for(const x of [-100,0,w/2,w,w+100]){
      for(const y of [-50,0,h/2,h,h+100]){
        const p=messagePopoverPosition180({x,y},w,h,310);
        assert.ok(p.left>=12,`left ${w} ${h} ${x}`);
        assert.ok(p.left+p.width<=w-12+0.001,`right ${w} ${h} ${x}`);
        assert.ok(p.top>=48,`top ${w} ${h} ${y}`);
        assert.ok(p.maxHeight<=Math.max(150,h),`height ${w} ${h}`);
        assert.ok(Number.isFinite(p.top)&&Number.isFinite(p.left));
      }
    }
  }
});
test('v180 invalid coordinates fall back to finite center, never NaN layout',()=>{
  for(const anchor of [null,{x:NaN,y:Infinity},{x:Infinity,y:NaN}]){
    const p=messagePopoverPosition180(anchor,NaN,Infinity);
    assert.ok(Object.values(p).every(Number.isFinite));
  }
});
