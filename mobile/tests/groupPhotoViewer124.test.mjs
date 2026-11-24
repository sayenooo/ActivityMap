import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleGroupPhotos124,photoPosition124,privateGroupPhotoSource124} from '../groupPhotoViewer124.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const mediaBubble=read('../GroupMediaBubble186.tsx');
const helper=read('../groupPhotoViewer124.ts');
const ids=[
 '11111111-1111-4111-8111-111111111111',
 '22222222-2222-4222-8222-222222222222',
 '33333333-3333-4333-8333-333333333333',
];
const row=(id,kind='photo',status='visible',extra={})=>
 ({id,media:{kind,status},deleted_at:null,...extra});

test('v124 gallery selects only visible, confirmed photo rows',()=>{
 assert.deepEqual(visibleGroupPhotos124([
  row(ids[0]),row(ids[1],'video'),row(ids[2],'photo','pending'),
 ]),[ids[0]]);
});
test('v124 no removed photo, tombstone or pending media appears in gallery',()=>{
 assert.deepEqual(visibleGroupPhotos124([
  row(ids[0],'photo','removed'),row(ids[1],'photo','pending'),
  row(ids[2],'photo','visible',{deleted_at:'2026-11-19T10:00:00Z'}),
 ]),[]);
});
test('v124 malformed and local IDs never become photo endpoints',()=>{
 assert.deepEqual(visibleGroupPhotos124([
  row('local-42'),row('javascript:alert(1)'),row(''),{id:null},
  row(ids[0]),
 ]),[ids[0]]);
});
test('v124 duplicates are shown exactly once in server history order',()=>{
 assert.deepEqual(visibleGroupPhotos124([
  row(ids[1]),row(ids[0]),row(ids[1]),row(ids[2])
 ]),[ids[1],ids[0],ids[2]]);
});
test('v124 invalid message collections return no gallery rows',()=>{
 for(const x of [null,undefined,{},'not-an-array',42])
  assert.deepEqual(visibleGroupPhotos124(x),[]);
});
test('v124 gallery is bounded to the last 100 loaded inputs, never fetches older history',()=>{
 const rows=Array.from({length:100},()=>({id:'local-failed',media:{kind:'photo',status:'visible'}}));
 rows.push(row(ids[0]));
 assert.deepEqual(visibleGroupPhotos124(rows),[]);
});
test('v124 selecting first photo has only a next neighbor',()=>{
 assert.deepEqual(photoPosition124(ids,ids[0]),{
  index:0,total:3,previousId:null,nextId:ids[1]});
});
test('v124 selecting a middle photo has real previous and next neighbors',()=>{
 assert.deepEqual(photoPosition124(ids,ids[1]),{
  index:1,total:3,previousId:ids[0],nextId:ids[2]});
});
test('v124 selecting last photo cannot navigate beyond the loaded list',()=>{
 assert.deepEqual(photoPosition124(ids,ids[2]),{
  index:2,total:3,previousId:ids[1],nextId:null});
});
test('v124 missing selection and non-member selected IDs yield no gallery position',()=>{
 for(const val of [null,undefined,'', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'])
  assert.equal(photoPosition124(ids,val),null);
 assert.equal(photoPosition124([],ids[0]),null);
 assert.equal(photoPosition124(ids.slice(0,1),'local-9'),null);
});
test('v124 oversized galleries cannot report a fake position',()=>{
 assert.equal(photoPosition124(Array.from({length:101},()=>ids[0]),ids[0]),null);
});
test('v124 private image source is HTTPS with JWT header, not a token in URL',()=>{
 const source=privateGroupPhotoSource124('https://activitymap-api-staging.onrender.com',
  ids[0],ids[1],'demo.token.signature');
 assert.equal(source?.uri,
  `https://activitymap-api-staging.onrender.com/api/v1/activities/${ids[0]}/media/${ids[1]}`);
 assert.deepEqual(source?.headers,{Authorization:'Bearer demo.token.signature'});
 assert.ok(!source?.uri.includes('demo.token.signature'));
 assert.ok(!source?.uri.includes('?'));
});
test('v124 URL builder rejects external, malformed and unauthenticated media sources',()=>{
 for(const base of ['http://localhost:8000','javascript:alert(1)','',
  'https://example.org/?token=bad','https://user:pass@example.org/'])
  assert.equal(privateGroupPhotoSource124(base,ids[0],ids[1],'secret'),null);
 assert.equal(privateGroupPhotoSource124('https://example.org',ids[0],ids[1],''),null);
 assert.equal(privateGroupPhotoSource124('https://example.org',ids[0],ids[1],'hello world'),null);
 assert.equal(privateGroupPhotoSource124('https://example.org','bad',ids[1],'valid'),null);
 assert.equal(privateGroupPhotoSource124('https://example.org',ids[0],'bad','valid'),null);
});
test('v124 group photo tap opens the viewer but does not add nested Pressables',()=>{
 assert.ok(group.includes('if(photoIds124.includes(item.id)&&activityId&&authToken){') &&
    group.includes('lastGroupTextTap199.current=null;openPhoto124(item.id);return;'));
 assert.ok(group.includes("accessibilityLabel={photoIds124.includes(item.id)&&activityId&&authToken"));
 assert.ok(!group.includes('onPress={()=>openPhoto124(item.id)}'));
 assert.ok(mediaBubble.includes('accessibilityLabel="Shared group photo"'));
});
test('v124 full screen viewer retains native Back and explicit close buttons',()=>{
 assert.ok(group.includes('<Modal visible={!!photoSource124} animationType="fade"'));
 assert.ok(group.includes('onRequestClose={closePhotoViewer191}'));
 assert.ok(group.includes('accessibilityLabel="Close photo viewer"'));
 assert.ok(group.includes('accessibilityLabel="Fullscreen group photo"'));
 assert.ok(group.includes('resizeMode="contain"'));
 assert.ok(group.includes('<SafeAreaView style={styles.photoViewer124}>'));
});
test('v124 previous/next nav can only use the currently visible gallery position',()=>{
 assert.ok(group.includes('photoPosition124(photoIds124,photoSelection124?.id)'));
 assert.ok(group.includes('disabled={!photoPositionCurrent124?.previousId}'));
 assert.ok(group.includes('disabled={!photoPositionCurrent124?.nextId}'));
 assert.ok(group.includes('movePhoto124(photoPositionCurrent124?.previousId||null)'));
 assert.ok(group.includes('movePhoto124(photoPositionCurrent124?.nextId||null)'));
 assert.ok(group.includes("Photo ${photoPositionCurrent124.index+1} of ${photoPositionCurrent124.total}"));
});
test('v124 account or group switch instantly invalidates private modal source',()=>{
 assert.ok(group.includes("photoSelection124?.scope===photoScope124"));
 assert.ok(group.includes("resetPhotoZoom126();setPhotoGridOpen189(false);setPhotoSelection124(null);"));
 assert.ok(group.includes('},[activityId,userId,authToken]'));
 assert.ok(group.includes('privateGroupPhotoSource124(BASE_URL,activityId,activePhotoId124,authToken)'));
 assert.ok(group.includes('const photoIds124=useMemo(()=>visibleGroupPhotos124(messages),[messages])'));
});
test('v124 private image never uses public URLs or shares JWT in URI',()=>{
 const sourceStart=group.indexOf('const photoSource124=');
 const sourceEnd=group.indexOf('useEffect(',sourceStart);
 assert.ok(sourceStart>=0&&sourceEnd>sourceStart);
 assert.ok(!group.slice(sourceStart,sourceEnd).includes('Linking.openURL('));
 assert.ok(!helper.includes('getPublicUrl'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('AsyncStorage'));
});
test('v124 photo load errors never falsely claim an accessible image',()=>{
 assert.ok(group.includes('onError={()=>{\n              if(!photoLoadIsCurrent191(photoLoadEvent191,photoLoadOwner191.current))return;'));
 assert.ok(group.includes('Could not load the private photo.'));
 assert.ok(group.includes('photoLoading124&&!photoFailed124'));
});
test('v124 existing photo JWT request and video signed-link flow stay present',()=>{
 assert.ok(mediaBubble.includes('privateGroupPhotoSource124(baseUrl,activityId,messageId,authToken)'));
 assert.ok(group.includes('if(canOpenVideo186){') &&
    group.includes('lastGroupTextTap199.current=null;void openGroupVideo(item.id);return;'));
 assert.ok(group.includes('/video-link`'));
 assert.ok(group.includes('await Linking.openURL(result.url)'));
});
test('v124 does not add new privileged endpoints or dependencies',()=>{
 const pkg=JSON.parse(read('../package.json'));
 assert.ok(pkg.dependencies['expo-image-picker']);
 assert.ok(!pkg.dependencies['expo-video']);
 assert.ok(helper.includes('headers:{Authorization:'));
 assert.ok(!helper.includes('service_role'));
 assert.ok(!helper.includes('request('));
});
test('v124 helper and group screen parse as TypeScript/JSX',()=>{
 for(const [name,source,kind] of [
  ['groupPhotoViewer124.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
