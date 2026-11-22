import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
 photoZoomScale126,photoTouchDistance126,photoPinchZoom126,
 photoClampPan126,photoIsDoubleTap126,
} from '../photoZoom126.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
// Normalize only file line endings: Windows Git checkouts can use CRLF.
const group=read('../ChatScreen.tsx').replace(/\r\n/g,'\n');
const helper=read('../photoZoom126.ts');
const tap=(time,x=160,y=240,id='message-1',scope='group-1')=>({time,x,y,id,scope});

test('v126 zoom scale is bounded from 1x to 3x, including untrusted values',()=>{
 for(const [value,expected] of [[0,1],[1,1],[1.5,1.5],[2,2],[3,3],[900,3],[-2,1]]){
  assert.equal(photoZoomScale126(value),expected);
 }
 for(const value of [NaN,Infinity,-Infinity]){
  assert.equal(photoZoomScale126(value),1);
 }
});
test('v126 valid 2-finger pinch distance is measured geometrically',()=>{
 assert.equal(photoTouchDistance126([{x:0,y:0},{x:30,y:40}]),50);
 assert.equal(photoTouchDistance126([{x:0,y:0},{x:1,y:1}]),null);
 assert.equal(photoTouchDistance126([{x:0,y:0}]),null);
 assert.equal(photoTouchDistance126([]),null);
 assert.equal(photoTouchDistance126(null),null);
 assert.equal(photoTouchDistance126([{x:0,y:0},{x:10,y:0},{x:20,y:0}]),null);
});
test('v126 malformed pinch coordinates or distances do not change zoom',()=>{
 assert.equal(photoTouchDistance126([{x:0,y:Infinity},{x:100,y:10}]),null);
 assert.equal(photoPinchZoom126(2,0,200),2);
 assert.equal(photoPinchZoom126(2,NaN,200),2);
 assert.equal(photoPinchZoom126(2,100,Infinity),2);
 assert.equal(photoPinchZoom126(2,100,-5),2);
});
test('v126 pinch zoom clamps both expansion and contraction',()=>{
 assert.equal(photoPinchZoom126(1,100,200),2);
 assert.equal(photoPinchZoom126(2,100,200),3);
 assert.equal(photoPinchZoom126(2,100,20),1);
 assert.equal(photoPinchZoom126(1.5,200,200),1.5);
});
test('v126 pan is bounded to the scaled viewport and resets at 1x',()=>{
 const viewport={width:200,height:300};
 assert.deepEqual(photoClampPan126({x:900,y:-900},2,viewport),{x:100,y:-150});
 assert.deepEqual(photoClampPan126({x:-20,y:15},2,viewport),{x:-20,y:15});
 assert.deepEqual(photoClampPan126({x:80,y:90},1,viewport),{x:0,y:0});
 assert.deepEqual(photoClampPan126({x:Infinity,y:NaN},2,viewport),{x:0,y:0});
 assert.deepEqual(photoClampPan126({x:10,y:20},2,{width:NaN,height:-50}),{x:0,y:0});
});
test('v126 double-tap requires the same photo and account/group scope',()=>{
 assert.ok(photoIsDoubleTap126(tap(100),tap(300,169,249)));
 assert.equal(photoIsDoubleTap126(tap(100),tap(400,170,250)),true);
 assert.equal(photoIsDoubleTap126(tap(100),tap(480)),false);
 assert.equal(photoIsDoubleTap126(tap(100),tap(130)),false);
 assert.equal(photoIsDoubleTap126(tap(100),tap(300,300,240)),false);
 assert.equal(photoIsDoubleTap126(tap(100),tap(300,160,240,'message-2')),false);
 assert.equal(photoIsDoubleTap126(tap(100),tap(300,160,240,'message-1','group-2')),false);
 assert.equal(photoIsDoubleTap126(null,tap(300)),false);
});
test('v126 the full-screen viewer resets on close, navigation, and identity change',()=>{
 assert.ok(group.includes('resetPhotoZoom126();setPhotoGridOpen189(false);setPhotoSelection124(null);'));
 assert.ok(group.includes('resetPhotoZoom126();\n    Keyboard.dismiss();'));
 assert.ok(group.includes('resetPhotoZoom126();\n    setPhotoLoading124(true);'));
 assert.ok(group.includes('setPhotoFailed124(false);resetPhotoZoom126();},[activityId,userId,authToken]'));
});
test('v126 zoomed gestures cannot trigger v125 gallery swipe',()=>{
 assert.ok(group.includes('photoZoomRef126.current>1&&event.nativeEvent.touches?.length===1'));
 assert.ok(group.includes('photoTouch125.current=null;\n              photoDrag126.current='));
 assert.ok(group.includes('if(drag){\n              if(Math.hypot('));
 assert.ok(group.includes('photoIsDoubleTap126(photoLastTap126.current,tap)'));
 assert.ok(group.includes('photoPinchZoom126(pinch.scale,pinch.distance,distance)'));
});
test('v126 zoom buttons remain accessible without new native dependencies',()=>{
 assert.ok(group.includes('accessibilityLabel="Zoom in photo"'));
 assert.ok(group.includes('accessibilityLabel="Zoom out photo"'));
 assert.ok(group.includes('accessibilityLabel="Reset photo zoom"'));
 assert.ok(group.includes('disabled={photoZoom126>=3}'));
 assert.ok(group.includes('disabled={photoZoom126<=1}'));
 const pkg=JSON.parse(read('../package.json'));
 assert.ok(!pkg.dependencies['react-native-gesture-handler']);
 assert.ok(!pkg.dependencies['react-native-reanimated']);
});
test('v126 private group photo JWT and visible-message gating are preserved',()=>{
 assert.ok(group.includes('privateGroupPhotoSource124(BASE_URL,activityId,activePhotoId124,authToken)'));
 assert.ok(group.includes('visibleGroupPhotos124(messages)'));
 assert.ok(group.includes("photoSelection124?.scope===photoScope124"));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('getPublicUrl'));
 assert.ok(!helper.includes('Authorization'));
});
test('v126 helper and edited screen remain parseable TypeScript/TSX',()=>{
 for(const [name,text,kind] of [
  ['photoZoom126.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const source=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
