import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleGroupPhotos124} from '../groupPhotoViewer124.ts';
import {groupPhotoGrid189} from '../groupPhotoGrid189.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../groupPhotoGrid189.ts');
const ids=Array.from({length:7},(_,i)=>
  String(i+1).padStart(8,'0')+'-1111-4111-8111-111111111111');
const source=(selected,token='demo.jwt.private')=>
  groupPhotoGrid189(selected,'https://api.example.com',ids[0],token);

test('v189 grid renders authorized loaded photos in their original order',()=>{
 const grid=source(ids.slice(0,4));
 assert.equal(grid.length,4);
 assert.deepEqual(grid.map(row=>row.id),ids.slice(0,4));
 assert.deepEqual(grid.map(row=>row.index),[0,1,2,3]);
 assert.ok(grid.every(row=>row.total===4));
});

test('v189 all grid images are private, with bearer token in headers only',()=>{
 const grid=source(ids.slice(0,3),'secret.JWT.session');
 assert.equal(grid.length,3);
 for(const row of grid){
   assert.equal(row.source.headers.Authorization,'Bearer secret.JWT.session');
   assert.ok(row.source.uri.startsWith('https://api.example.com/api/v1/activities/'));
   assert.ok(!row.source.uri.includes('secret.JWT.session'));
   assert.ok(!row.source.uri.includes('?'));
 }
 assert.ok(!helper.includes('getPublicUrl'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('AsyncStorage'));
});

test('v189 pending, removed, deleted and video messages never appear in shared photo grid',()=>{
 const messages=[
  {id:ids[0],media:{kind:'photo',status:'visible'}},
  {id:ids[1],media:{kind:'photo',status:'pending'}},
  {id:ids[2],media:{kind:'photo',status:'removed'}},
  {id:ids[3],media:{kind:'video',status:'visible'}},
  {id:ids[4],media:{kind:'photo',status:'visible'},deleted_at:'2026-11-22T00:00:00Z'},
  {id:ids[5],media:{kind:'photo',status:'visible'}},
 ];
 const allowed=visibleGroupPhotos124(messages);
 assert.deepEqual(allowed,[ids[0],ids[5]]);
 assert.deepEqual(source(allowed).map(item=>item.id),allowed);
});

test('v189 invalid auth, malformed ids or duplicate ids fail closed',()=>{
 for(const allowed of [null,undefined,[],[ids[0],ids[0]],[ids[0],'not-a-uuid'],
   [...ids,'not-a-uuid']]){
   assert.deepEqual(source(allowed),[]);
 }
 assert.deepEqual(source([ids[0]],''),[]);
 assert.deepEqual(source([ids[0]],'has whitespace'),[]);
 assert.deepEqual(groupPhotoGrid189([ids[0]],'http://localhost:8000',ids[0],'valid'),[]);
 assert.deepEqual(groupPhotoGrid189([ids[0]],'https://example.com',undefined,'valid'),[]);
});

test('v189 never tries to display more than 100 loaded photos',()=>{
 const hundred=Array.from({length:100},(_,i)=>
   (i+1).toString(16).padStart(8,'0')+'-1111-4111-8111-111111111111');
 assert.equal(source(hundred).length,100);
 assert.deepEqual(source([...hundred,ids[0]]),[]);
});

test('v189 the existing modal presents a two-column grid without a second nested modal',()=>{
 assert.ok(group.includes('visible={!!photoSource124} animationType="fade"'));
 assert.ok(group.includes("photoGridOpen189\n          ? <FlatList"));
 assert.ok(group.includes('data={photoGridData189}'));
 assert.ok(group.includes('numColumns={2}'));
 assert.ok(group.includes('style={styles.photoGridList189}'));
 assert.ok(group.includes('keyExtractor={item=>item.id}'));
 assert.ok(group.includes('initialNumToRender={8}'));
 assert.ok(group.includes('maxToRenderPerBatch={8}'));
 assert.ok(group.includes('windowSize={5}'));
 assert.ok(group.includes('shared photos · loaded history'));
 assert.ok(group.includes('accessibilityLabel="Shared group photo grid"'));
 assert.ok(group.includes('onPress={()=>{movePhoto124(item.id);setPhotoGridOpen189(false);}}'));
});

test('v189 grid is opened and closed explicitly, with account scope reset',()=>{
 assert.ok(group.includes("accessibilityLabel={photoGridOpen189?'Back to selected photo':'Show shared photo grid'}"));
 assert.ok(group.includes('onPress={()=>{resetPhotoZoom126();setPhotoGridOpen189(open=>!open);}}'));
 assert.ok(group.includes('onRequestClose={closePhotoViewer191}'));
 assert.ok(group.includes('resetPhotoZoom126();setPhotoGridOpen189(false);setPhotoSelection124(null);'));
 assert.ok(group.includes("groupPhotoGrid189(photoIds124,BASE_URL,activityId,authToken)"));
 assert.ok(group.includes('const photoIds124=useMemo(()=>visibleGroupPhotos124(messages),[messages])'));
 assert.ok(group.includes('accessibilityState={{selected:item.id===activePhotoId124}}'));
});

test('v189 navigating grid does not modify original message records or break gestures',()=>{
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('keyExtractor={item => item.id}'));
 assert.ok(group.includes('onLongPress={event => {'));
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
 assert.ok(group.includes('onPress={()=>movePhoto124(thumb.id)}'));
 assert.ok(group.includes('photoSwipeTarget125(photoPositionCurrent124,start,'));
 assert.ok(group.includes('photoPinchZoom126('));
 assert.ok(group.includes('resetPhotoZoom126();'));
});

test('v189 grid helper and group TSX source parse cleanly',()=>{
 for(const [name,src,kind] of [
  ['groupPhotoGrid189.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
   const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>
     ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
