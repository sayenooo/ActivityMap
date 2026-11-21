import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {photoSwipeTarget125} from '../photoSwipe125.ts';
import {photoPosition124} from '../groupPhotoViewer124.ts';

const ids=[
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
];
const start={x:200,y:260};
const photo=photoPosition124(ids,ids[1]);
const screen=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const helper=readFileSync(new URL('../photoSwipe125.ts',import.meta.url),'utf8');

test('v125 left and right swipes navigate only between already loaded neighbors',()=>{
  assert.equal(photoSwipeTarget125(photo,start,{x:100,y:259}),ids[2]);
  assert.equal(photoSwipeTarget125(photo,start,{x:300,y:261}),ids[0]);
});
test('v125 taps and short drags do not navigate',()=>{
  for(const x of [200,190,250,137,263]){
    assert.equal(photoSwipeTarget125(photo,start,{x,y:260}),null);
  }
});
test('v125 vertical and diagonal pans do not change the photo',()=>{
  for(const point of [{x:110,y:80},{x:290,y:440},{x:201,y:90},
    {x:105,y:330}]){
    assert.equal(photoSwipeTarget125(photo,start,point),null);
  }
});
test('v125 gallery boundaries cannot wrap or guess missing media',()=>{
  assert.equal(photoSwipeTarget125(photoPosition124(ids,ids[0]),
    start,{x:300,y:260}),null);
  assert.equal(photoSwipeTarget125(photoPosition124(ids,ids[2]),
    start,{x:100,y:260}),null);
  assert.equal(photoSwipeTarget125(null,start,{x:100,y:260}),null);
});
test('v125 invalid or non-finite touch coordinates are safely ignored',()=>{
  assert.equal(photoSwipeTarget125(photo,null,{x:100,y:260}),null);
  assert.equal(photoSwipeTarget125(photo,start,null),null);
  assert.equal(photoSwipeTarget125(photo,{x:Infinity,y:200},{x:100,y:200}),null);
  assert.equal(photoSwipeTarget125(photo,start,{x:NaN,y:200}),null);
});
test('v125 group screen guards multi-touch and stale group/photo selection',()=>{
  assert.ok(screen.includes("import {photoSwipeTarget125} from './photoSwipe125';"));
  assert.ok(screen.includes("event.nativeEvent.touches?.length===1"));
  assert.ok(screen.includes("event.nativeEvent.touches?.length>1"));
  assert.ok(screen.includes("start.scope!==photoScope124||start.id!==activePhotoId124"));
  assert.ok(screen.includes("photoSwipeTarget125(photoPositionCurrent124,start"));
  assert.ok(screen.includes('onTouchCancel={()=>{photoTouch125.current=null;}}'));
});
test('v125 preserves explicit accessible arrows and private JWT image source',()=>{
  assert.ok(screen.includes('accessibilityLabel="Previous photo"'));
  assert.ok(screen.includes('accessibilityLabel="Next photo"'));
  assert.ok(screen.includes('accessibilityLabel="Close photo viewer"'));
  assert.ok(screen.includes('privateGroupPhotoSource124(BASE_URL,activityId,activePhotoId124,authToken)'));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('Linking.'));
  assert.ok(!helper.includes('AsyncStorage'));
});
test('v125 new helper and group screen parse as TypeScript/JSX',()=>{
  for(const [name,source,kind] of [
    ['photoSwipe125.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
