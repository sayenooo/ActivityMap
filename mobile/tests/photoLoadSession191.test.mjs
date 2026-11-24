import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {photoLoadIsCurrent191} from '../photoLoadSession191.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const source=read('../photoLoadSession191.ts');
const screen=read('../ChatScreen.tsx');
const load=(id='photo-A',scope='group-1|user-1|auth-1',generation=1)=>
  ({photoId:id,scope,generation});

test('v191 only the same private photo, scope and generation may finish loading',()=>{
  assert.equal(photoLoadIsCurrent191(load(),load()),true);
  assert.equal(photoLoadIsCurrent191(load(),load('photo-B')),false);
  assert.equal(photoLoadIsCurrent191(load(),load('photo-A','group-2|user-1|auth-1')),false);
  assert.equal(photoLoadIsCurrent191(load(),load('photo-A','group-1|user-2|auth-1')),false);
  assert.equal(photoLoadIsCurrent191(load(),load('photo-A','group-1|user-1|auth-2')),false);
  assert.equal(photoLoadIsCurrent191(load(),load('photo-A','group-1|user-1|auth-1',2)),false);
});

test('v191 late error from photo A does not overwrite newly loading photo B',()=>{
  const a=load('photo-A','group-1|account',10);
  const b=load('photo-B','group-1|account',11);
  assert.equal(photoLoadIsCurrent191(a,b),false);
  assert.equal(photoLoadIsCurrent191(b,b),true);
  assert.equal(photoLoadIsCurrent191(a,null),false);
});

test('v191 closing and reopening the same photo is a distinct load session',()=>{
  const first=load('photo-A','group-1|account',30);
  const reopened=load('photo-A','group-1|account',31);
  assert.equal(photoLoadIsCurrent191(first,reopened),false);
  assert.equal(photoLoadIsCurrent191(reopened,reopened),true);
});

test('v191 malformed callback identities never update loading status',()=>{
  for(const bad of [null,undefined,{},load('', 'scope', 1),
    load('id','',1),load('id','scope',-1),load('id','scope',1.5),
    load('id','scope',Infinity),load('id','scope',NaN)]){
    assert.equal(photoLoadIsCurrent191(bad,load()),false);
  }
});

test('v191 viewer invalidates queued callbacks before changing selected photo',()=>{
  assert.ok(screen.includes('const photoLoadGeneration191=useRef(0);'));
  assert.ok(screen.includes('const photoLoadOwner191=useRef<PhotoLoadSession191|null>(null);'));
  assert.ok(screen.includes('photoLoadGeneration191.current+=1;'));
  assert.ok(screen.includes('photoLoadOwner191.current=null;'));
  const opening=screen.slice(screen.indexOf('  function openPhoto124('),
    screen.indexOf('  function openGroupPhotoGrid190('));
  assert.ok(opening.includes('invalidatePhotoLoad191();'));
  assert.equal(opening.split('invalidatePhotoLoad191();').length-1,2);
  assert.ok(screen.includes('const photoLoadEvent191:PhotoLoadSession191|null=photoSource124'));
  assert.ok(screen.includes('photoLoadOwner191.current=photoLoadEvent191;'));
});

test('v191 native Image events recheck identity on load start, completion and error',()=>{
  const image=screen.slice(screen.indexOf('{photoSource124 && <Image'),
    screen.indexOf('{photoLoading124&&!photoFailed124',screen.indexOf('{photoSource124 && <Image')));
  assert.ok(image.includes('onLoadStart={()=>{'));
  assert.ok(image.includes('onLoadEnd={()=>{'));
  assert.ok(image.includes('onError={()=>{'));
  assert.equal(image.split('photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current)').length-1,3);
  assert.ok(image.includes('key={activePhotoId124+\':\'+photoLoadEvent191?.generation}'));
  assert.ok(!image.includes('key={activePhotoId124+\':\'+photoScope124'));
});

test('v191 all close/back and account reset paths invalidate old load events',()=>{
  assert.ok(screen.includes('function closePhotoViewer191(){'));
  assert.ok(screen.includes('invalidatePhotoLoad191();\n    resetPhotoZoom126();'));
  assert.ok(screen.includes('onRequestClose={closePhotoViewer191}'));
  assert.ok(screen.includes('onPress={closePhotoViewer191}'));
  assert.ok(screen.includes('useEffect(()=>{closePhotoViewer191();},[activityId,userId,authToken]);'));
  assert.ok(screen.includes('if(photoSelection124&&!photoSource124)closePhotoViewer191();'));
});

test('v191 helper and group TSX still parse cleanly',()=>{
  for(const [name,code,kind] of [
    ['photoLoadSession191.ts',source,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX]]){
    const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
