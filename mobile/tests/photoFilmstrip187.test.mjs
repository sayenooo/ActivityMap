import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {photoFilmstrip187} from '../photoFilmstrip187.ts';
import {visibleGroupPhotos124,privateGroupPhotoSource124} from '../groupPhotoViewer124.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../photoFilmstrip187.ts');
const ids=Array.from({length:7},(_,i)=>
  String(i+1).padStart(8,'0')+'-1111-4111-8111-111111111111');

test('v187 filmstrip shows at most 5 already loaded photo IDs near the selection',()=>{
  const first=photoFilmstrip187(ids,ids[0]);
  assert.deepEqual(first.map(row=>row.id),ids.slice(0,5));
  assert.deepEqual(first.map(row=>row.index),[0,1,2,3,4]);
  assert.equal(first.filter(row=>row.selected).length,1);

  const middle=photoFilmstrip187(ids,ids[3]);
  assert.deepEqual(middle.map(row=>row.id),ids.slice(1,6));
  assert.equal(middle[2].selected,true);
  assert.equal(middle[2].total,7);

  const last=photoFilmstrip187(ids,ids[6]);
  assert.deepEqual(last.map(row=>row.id),ids.slice(2,7));
  assert.equal(last[4].selected,true);
});

test('v187 short albums, one photo and bounded custom limits are supported',()=>{
  assert.deepEqual(photoFilmstrip187(ids.slice(0,1),ids[0]).map(x=>x.id),[ids[0]]);
  assert.deepEqual(photoFilmstrip187(ids.slice(0,2),ids[0]).map(x=>x.id),ids.slice(0,2));
  assert.equal(photoFilmstrip187(ids,ids[3],2).length,2);
  assert.equal(photoFilmstrip187(ids,ids[3],99).length,5);
  assert.equal(photoFilmstrip187(ids,ids[3],-1).length,5);
  assert.equal(photoFilmstrip187(ids,ids[3],NaN).length,5);
});

test('v187 invalid or missing selection never guesses photos or fetches history',()=>{
  for(const id of [undefined,null,'','bad',
    'ffffffff-ffff-4fff-8fff-ffffffffffff']){
    assert.deepEqual(photoFilmstrip187(ids,id),[]);
  }
  assert.deepEqual(photoFilmstrip187([],ids[0]),[]);
  assert.deepEqual(photoFilmstrip187(null,ids[0]),[]);
  assert.deepEqual(photoFilmstrip187(Array.from({length:101},()=>ids[0]),ids[0]),[]);
  for(const token of ['fetch(','api(','getPublicUrl','AsyncStorage','Linking.openURL']){
    assert.ok(!helper.includes(token),token);
  }
});

test('v187 only the caller’s server-visible photos may become preview thumbnails',()=>{
  const rows=[
    {id:ids[0],media:{kind:'photo',status:'visible'}},
    {id:ids[1],media:{kind:'photo',status:'pending'}},
    {id:ids[2],media:{kind:'video',status:'visible'}},
    {id:ids[3],media:{kind:'photo',status:'removed'}},
    {id:ids[4],media:{kind:'photo',status:'visible'},deleted_at:'2026-11-22T00:00:00Z'},
    {id:ids[5],media:{kind:'photo',status:'visible'}},
  ];
  const visible=visibleGroupPhotos124(rows);
  assert.deepEqual(visible,[ids[0],ids[5]]);
  assert.deepEqual(photoFilmstrip187(visible,ids[0]).map(x=>x.id),visible);
  assert.deepEqual(photoFilmstrip187(visible,ids[1]),[]);
});

test('v187 thumbnail requests use the same HTTPS private endpoint with bearer header',()=>{
  const source=privateGroupPhotoSource124('https://api.example.com',
    ids[0],ids[1],'test.jwt.secret');
  assert.ok(source);
  assert.equal(source.headers.Authorization,'Bearer test.jwt.secret');
  assert.ok(!source.uri.includes('test.jwt.secret'));
  assert.ok(screen.includes('privateGroupPhotoSource124(BASE_URL,activityId,thumb.id,authToken)'));
  assert.ok(screen.includes('!!photoSource124&&photoStrip187.length>1'));
  assert.ok(!screen.includes('getPublicUrl('));
});

test('v187 accessible thumbnail tap uses existing photo viewer navigation and zoom reset',()=>{
  assert.ok(screen.includes('const photoStrip187=useMemo(()=>photoFilmstrip187(photoIds124,activePhotoId124)'));
  assert.ok(screen.includes('accessibilityLabel="Nearby group photos"'));
  assert.ok(screen.includes('accessibilityState={{selected:thumb.selected}}'));
  assert.ok(screen.includes('disabled={thumb.selected}'));
  assert.ok(screen.includes('onPress={()=>movePhoto124(thumb.id)}'));
  assert.ok(screen.includes('accessibilityLabel={`View photo ${thumb.index+1} of ${thumb.total}`}'));
  assert.ok(screen.includes('function movePhoto124(nextId:string|null)'));
  assert.ok(screen.includes('resetPhotoZoom126();'));
  assert.ok(screen.includes('accessibilityLabel="Previous photo"'));
  assert.ok(screen.includes('accessibilityLabel="Next photo"'));
  assert.ok(screen.includes('photoStripSelected187:{borderColor:'));
});

test('v187 thumbnail image sources remain stable across pinch and pan updates',()=>{
  assert.ok(screen.includes('const photoThumbSources187=useMemo(()=>{'));
  assert.ok(screen.includes('return photoStrip187.flatMap(thumb=>{'));
  assert.ok(screen.includes('},[photoStrip187,activityId,authToken,isForeground]);'));
  assert.ok(screen.includes('photoThumbSources187.map(thumb=>'));
  assert.ok(screen.includes('source={thumb.source}'));
  assert.ok(!screen.includes('source={thumbSource}'));
});

test('v187 helper and group chat TSX parse cleanly',()=>{
  for(const [name,source,kind] of [
    ['photoFilmstrip187.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
