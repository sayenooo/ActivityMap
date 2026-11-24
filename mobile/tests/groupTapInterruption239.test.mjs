import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupTapInterrupted239} from '../groupTapInterruption239.ts';
import {groupDoubleTap199} from '../groupDoubleTap199.ts';
import {messageSwipe128} from '../messageGestures128.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../groupTapInterruption239.ts');

test('v239 stationary first and second taps can still form one heart',()=>{
 const scope='event|user|token';
 const previous=groupDoubleTap199(null,'message',scope,1000,20,30,true);
 assert.equal(groupTapInterrupted239(2,3),false);
 const second=groupDoubleTap199(previous.next,'message',scope,1100,22,33,true);
 assert.deepEqual(second,{heart:true,next:null});
});
test('v239 ordinary 14px tap jitter is not mistaken for a swipe',()=>{
 for(const [dx,dy] of [[0,0],[3,4],[-8,9],[0,14],[14,0]])
   assert.equal(groupTapInterrupted239(dx,dy),false);
});
test('v239 exact boundary is accepted but larger movement is canceled',()=>{
 assert.equal(groupTapInterrupted239(14,0),false);
 assert.equal(groupTapInterrupted239(14.01,0),true);
});
test('v239 vertical scrolling breaks the armed text double tap',()=>{
 for(const [dx,dy] of [[0,15],[0,85],[4,-22]])
   assert.equal(groupTapInterrupted239(dx,dy),true);
});
test('v239 short horizontal drags do not register as quick hearts',()=>{
 for(const dx of [15,-15,36,-64,90,-90])
   assert.equal(groupTapInterrupted239(dx,0),true);
 assert.equal(messageSwipe128(-36,0,true,true),null,
   'small swipe should not trigger reaction either');
});
test('v239 diagonal movement is not misread as a stationary tap',()=>{
 for(const [dx,dy] of [[11,11],[-12,11],[20,20]])
   assert.equal(groupTapInterrupted239(dx,dy),true);
});
test('v239 multi-touch never primes or completes a reaction',()=>{
 for(const touchCount of [0,2,3,4,'1',null,NaN])
   assert.equal(groupTapInterrupted239(0,0,touchCount),true);
});
test('v239 missing and corrupt touch coordinates fail closed',()=>{
 for(const value of [NaN,Infinity,-Infinity,null,undefined,'1',{}]){
   assert.equal(groupTapInterrupted239(value,0),true);
   assert.equal(groupTapInterrupted239(0,value),true);
 }
});
test('v239 touch move and cancel both clear a previously armed double tap',()=>{
 for(const mark of [
  'onTouchMove={event => {',
  'onTouchCancel={()=>{',
  'if(!finger||groupTapInterrupted239(finger.pageX-origin.x,finger.pageY-origin.y))',
  'if(groupTapInterrupted239(dx,dy))interruptTextTap239();',
  'lastGroupTextTap199.current=null;',
  'tapInterrupted239.current=true;',
 ])assert.ok(screen.includes(mark),mark);
});
test('v239 a canceled/dragged Pressable cannot call the double tap detector',()=>{
 const start=screen.indexOf('onPress={event=>{',screen.indexOf('accessibilityLabel={photoIds124.includes'));
 const end=screen.indexOf('groupDoubleTap199(lastGroupTextTap199.current,',start);
 assert.ok(start>=0&&end>start);
 const block=screen.slice(start,end);
 assert.ok(block.includes('if(tapInterrupted239.current){'));
 assert.ok(block.includes('lastGroupTextTap199.current=null;return;'));
});
test('v239 multi-finger input is not interpreted as a Reply or heart swipe',()=>{
 const start=screen.indexOf('onTouchEnd={event => {',screen.indexOf('accessibilityLabel={photoIds124.includes'));
 const end=screen.indexOf('const gesture=messageSwipe128(dx,dy,',start);
 assert.ok(start>=0&&end>start);
 assert.ok(screen.slice(start,end).includes('multiTouch239.current ||'));
 assert.ok(screen.slice(start,end).includes('interruptTextTap239();'));
});
test('v239 preserves deliberate authorized gestures, media and long press',()=>{
 for(const fragment of [
  'groupQuickHeartAllowed203(item,isSafeGifUrl(item.content))',
  "if(tap199.heart)void reactToMessage(item.id,'❤️',true)",
  "if(gesture==='reply'){",
  'setReplyTo(item); setActionMessage(null);',
  "}else if(gesture==='heart'){",
  "void reactToMessage(item.id,'❤️',true)",
  'if(photoIds124.includes(item.id)&&activityId&&authToken){',
  'if(canOpenVideo186){',
  'onLongPress={event => {',
 ])assert.ok(screen.includes(fragment),fragment);
});
test('v239 helper is pure and new sources parse as TypeScript/TSX',()=>{
 for(const unsafe of ['fetch(', 'api(', 'setTimeout(', 'AsyncStorage','SecureStore'])
   assert.ok(!helper.includes(unsafe),unsafe);
 for(const [name,src,kind] of [
  ['groupTapInterruption239.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
