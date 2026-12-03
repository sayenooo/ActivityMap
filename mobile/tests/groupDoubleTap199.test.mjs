import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupDoubleTap199} from '../groupDoubleTap199.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const source=read('../groupDoubleTap199.ts');
const screen=read('../ChatScreen.tsx');
const scope='activity-1|person-1|auth-scope';

const tap=(previous,id='verified',at=1000,x=20,y=30,enabled=true)=>
  groupDoubleTap199(previous,id,scope,at,x,y,enabled);

test('v199 first tap has no side effect; second close tap on same message triggers exactly one heart',()=>{
  const first=tap(null);
  assert.equal(first.heart,false);
  assert.ok(first.next);
  const second=tap(first.next,'verified',1140,24,30);
  assert.deepEqual(second,{heart:true,next:null});
  const third=tap(second.next,'verified',1250,25,31);
  assert.equal(third.heart,false);
  assert.ok(third.next);
});

test('v199 two different messages must never form a double-tap pair',()=>{
  const first=tap(null,'a');
  const second=tap(first.next,'b',1100);
  assert.equal(second.heart,false);
  assert.equal(second.next?.id,'b');
});

test('v199 another account or activity scope resets the matching pair',()=>{
  const first=tap(null);
  const another=groupDoubleTap199(first.next,'verified','activity-2|person-2',1120,20,30,true);
  assert.equal(another.heart,false);
  assert.equal(another.next?.scope,'activity-2|person-2');
});

test('v199 timeout and ghost events cannot react',()=>{
  const start=tap(null);
  assert.equal(tap(start.next,'verified',1020).heart,false);
  assert.equal(tap(start.next,'verified',1340).heart,true);
  assert.equal(tap(start.next,'verified',1341).heart,false);
  assert.equal(tap(start.next,'verified',2000).heart,false);
  assert.equal(tap(start.next,'verified',1100,100,30).heart,false);
  assert.equal(tap(start.next,'verified',1100,20,100).heart,false);
});

test('v199 read-only, disabled reactions and pending IDs never register',()=>{
  const first=tap(null);
  assert.deepEqual(tap(first.next,'verified',1100,20,30,false),{heart:false,next:null});
  assert.deepEqual(tap(null,'local-1'),{heart:false,next:null});
  assert.deepEqual(tap(null,'x'.repeat(129)),{heart:false,next:null});
  assert.deepEqual(tap(null,''),{heart:false,next:null});
});

test('v199 invalid coordinates, timestamps and malformed input fail closed',()=>{
  for(const value of [NaN,Infinity,-Infinity,undefined,null,'40',{}]){
    assert.deepEqual(groupDoubleTap199(null,'verified',scope,value,20,30,true),{heart:false,next:null});
    assert.deepEqual(groupDoubleTap199(null,'verified',scope,1000,value,30,true),{heart:false,next:null});
    assert.deepEqual(groupDoubleTap199(null,'verified',scope,1000,20,value,true),{heart:false,next:null});
  }
});

test('v199 group UI restricts double tap to text, unlocked and authorized messages',()=>{
  for(const required of [
    "import {groupDoubleTap199} from './groupDoubleTap199';",
    'lastGroupTextTap199.current=null;',
    'groupDoubleTap199(lastGroupTextTap199.current,',
    'event.nativeEvent.pageX,event.nativeEvent.pageY,mayHeart199',
    'if(tap199.heart)void reactToMessage(item.id,\'❤️\',true)',
    'quickHeartAllowed128(item)',
    'groupQuickHeartAllowed203(item,isSafeGifUrl(item.content))',
    'if(photoIds124.includes(item.id)&&activityId&&authToken){',
    'if(canOpenVideo186){',
    'if(swipeHandled.current||longPressHandled.current){',
    'const gesture=messageSwipe128(dx,dy,',
    'onLongPress={event => {',
  ])assert.ok(screen.includes(required),required);
  assert.ok(screen.includes('useEffect(()=>{lastGroupTextTap199.current=null;},[photoScope124]);'));
});

test('v199 new helper makes no network calls and TypeScript modules parse',()=>{
  for(const forbidden of ['fetch(', 'api(', 'setInterval(', 'setTimeout(', 'AsyncStorage','SecureStore']){
    assert.ok(!source.includes(forbidden),forbidden);
  }
  for(const [name,text,kind] of [
    ['groupDoubleTap199.ts',source,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const tree=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(tree.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
