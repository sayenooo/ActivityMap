import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {galleryPilotPreflight123,confirmedGroupUpload123} from '../galleryPilot123.ts';
import {galleryVideoMime,sourcePhotoMime,sizeWithinLimit} from '../groupMediaValidation.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const uploader=read('../groupMedia.ts');
const helper=read('../galleryPilot123.ts');
const val=read('../groupMediaValidation.ts');
const id='11111111-1111-4111-8111-111111111111';
const photo={uri:'file:///tmp/IMG_01.JPG',type:'image',mimeType:'image/jpeg',
  fileName:'IMG_01.JPG',fileSize:180000};
const video={uri:'file:///tmp/clip.mp4',type:'video',mimeType:'video/mp4',
  fileName:'old.MOV',fileSize:1000000};
const serverReply=(kind='photo',status='visible')=>({id,media:{kind,status}});

test('v123 ordinary iPhone JPEG photo passes only when group allows photos',()=>{
 assert.deepEqual(galleryPilotPreflight123(photo,true,false),{ok:true,kind:'photo'});
 assert.deepEqual(galleryPilotPreflight123(photo,false,true),
  {ok:false,reason:'Photos are disabled in this group.'});
});
test('v123 HEIC Photos export is accepted for later safe local conversion',()=>{
 const asset={...photo,uri:'file:///tmp/export.HEIC',mimeType:'image/heic',
  fileName:'photo.heic'};
 assert.deepEqual(galleryPilotPreflight123(asset,true,true),{ok:true,kind:'photo'});
 assert.equal(sourcePhotoMime(asset.mimeType,asset.fileName,asset.uri),null);
});
test('v123 exported video extension wins over the original filename',()=>{
 assert.equal(galleryVideoMime('video/quicktime','old.mov','file:///tmp/export.mp4'),
  'video/mp4');
 assert.deepEqual(galleryPilotPreflight123(video,true,true),{ok:true,kind:'video'});
});
test('v123 exported video MIME wins when URI has no extension',()=>{
 assert.equal(galleryVideoMime('video/mp4','old.MOV','file:///tmp/temporary-file'),
  'video/mp4');
 assert.equal(galleryVideoMime('video/quicktime','old.mp4','file:///tmp/temporary-file'),
  'video/quicktime');
});
test('v123 video without a known MOV/MP4 signal is rejected, not guessed QuickTime',()=>{
 const unknown={...video,uri:'file:///tmp/video',mimeType:null,fileName:null};
 const result=galleryPilotPreflight123(unknown,true,true);
 assert.equal(result.ok,false);
 assert.match(result.reason,/MOV and MP4/);
 assert.ok(!uploader.includes("asset.type==='video'?'video/quicktime'"));
});
test('v123 video permission denial works independently from photo permission',()=>{
 const result=galleryPilotPreflight123(video,true,false);
 assert.equal(result.ok,false);
 assert.match(result.reason,/Videos are disabled/);
});
test('v123 local file URI is mandatory to avoid uploading remote URLs',()=>{
 for(const uri of ['',undefined,'https://example.org/signed.jpg','data:image/jpeg;base64,AAA']){
  assert.equal(galleryPilotPreflight123({...photo,uri},true,true).ok,false);
 }
});
test('v123 gallery type must be an actual photo or video',()=>{
 for(const type of ['unknown',null,undefined,'audio']){
  assert.equal(galleryPilotPreflight123({...photo,type},true,true).ok,false);
 }
});
test('v123 server-aligned photo limit accepts 40 MB but rejects larger files',()=>{
 assert.equal(sizeWithinLimit(40000000,'photo'),true);
 assert.equal(sizeWithinLimit(40000001,'photo'),false);
 assert.equal(galleryPilotPreflight123({...photo,fileSize:40000000},true,true).ok,true);
 assert.match(galleryPilotPreflight123({...photo,fileSize:40000001},true,true).reason,/40 MB/);
});
test('v123 server-aligned video limit accepts 15 MB but rejects larger files',()=>{
 assert.equal(sizeWithinLimit(15000000,'video'),true);
 assert.equal(sizeWithinLimit(15000001,'video'),false);
 assert.equal(galleryPilotPreflight123({...video,fileSize:15000001},true,true).ok,false);
});
test('v123 empty, negative, NaN and infinite picker sizes fail closed',()=>{
 for(const size of [0,-2,127,NaN,Infinity,-Infinity]){
  assert.equal(galleryPilotPreflight123({...photo,fileSize:size},true,true).ok,false);
 }
});
test('v123 unknown iPhone picker fileSize is deferred to native File.size',()=>{
 for(const fileSize of [null,undefined]){
  assert.equal(galleryPilotPreflight123({...photo,fileSize},true,true).ok,true);
 }
 assert.ok(uploader.includes("const input=new File(asset.uri)"));
 assert.ok(uploader.includes("if(!sizeWithinLimit(input.size,'photo'))"));
 assert.ok(uploader.includes("if(!sizeWithinLimit(file.size,'video'))"));
});
test('v123 mislabeled HEIC with a legacy JPEG name gets converted instead of raw upload',()=>{
 assert.equal(sourcePhotoMime('image/heic','old.jpg','file:///tmp/no-extension'),null);
 assert.equal(sourcePhotoMime('image/jpeg','old.heic','file:///tmp/converted.jpeg'),'image/jpeg');
 assert.ok(uploader.includes("format:SaveFormat.JPEG,compress:0.94"));
});
test('v123 upload confirmation requires real UUID and matching kind/status',()=>{
 assert.equal(confirmedGroupUpload123(serverReply(),'photo'),true);
 assert.equal(confirmedGroupUpload123(serverReply('video','pending'),'video'),true);
 assert.equal(confirmedGroupUpload123(serverReply('video'),'photo'),false);
});
test('v123 rejected, removed or unverified server replies never claim upload success',()=>{
 for(const row of [null,undefined,{},[],{id:'unknown',media:{kind:'photo',status:'visible'}},
  serverReply('photo','removed'),serverReply('audio','visible'),{id}]){
  assert.equal(confirmedGroupUpload123(row,'photo'),false);
 }
});
test('v123 client checks server response and never automatically resends ambiguous transfers',()=>{
 assert.ok(uploader.includes('confirmedGroupUpload123(result,media.kind)'));
 assert.ok(uploader.includes('Upload status is unknown. Check the group chat before trying again.'));
 assert.ok(uploader.includes('Upload response was not confirmed. Check the chat before trying again.'));
 assert.ok(!uploader.includes('new FormData()'));
 assert.ok(!uploader.includes('setInterval('));
 assert.ok(uploader.includes("body:media.file,signal:controller.signal"));
});
test('v123 beta iPhone gallery requires explicit confirmation and is not globally enabled',()=>{
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('Try gallery upload · beta'));
 assert.ok(group.includes('accessibilityLabel="Try gallery upload beta"'));
 assert.ok(group.includes("Alert.alert('Try photo/video upload · beta'"));
 assert.ok(group.includes("{text:'Cancel',style:'cancel'}"));
 assert.ok(group.includes("{text:'Choose file',onPress:()=>{"));
 assert.ok(group.includes('if(!currentGroupSend202(alertRevision212,gallerySession212.current))return;'));
 assert.ok(group.includes('attachments122.gallery && <Pressable'));
});
test('v123 selecting a media asset is protected against duplicate picker taps',()=>{
 assert.ok(group.includes('const uploadInFlight123=useRef<{revision:number;active:boolean}>({'));
 assert.ok(group.includes('uploadLockedNow212()||uploadBusy||busy'));
 assert.ok(group.indexOf('uploadInFlight123.current={revision:startedRevision212,active:true}')<group.indexOf('ImagePicker.launchImageLibraryAsync'));
 assert.ok(group.includes('uploadInFlight123.current={revision:startedRevision212,active:false};'));
});
test('v123 switching group/account in native picker blocks an old upload callback',()=>{
 assert.ok(group.includes('galleryOwner123.current={activityId,authToken}'));
 assert.ok(group.includes('galleryOwner123.current.activityId!==owner123.activityId'));
 assert.ok(group.includes('galleryOwner123.current.authToken!==owner123.authToken'));
 assert.ok(group.includes('gallerySelection184(picked.assets,'));
});
test('v123 beta gallery never advertises permissions the server has not granted',()=>{
 assert.ok(group.includes('galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos'));
 assert.ok(group.includes('chat.status!==\'ACTIVE\''));
 assert.ok(group.includes('disabled={uploadBusy||busy||!groupSettings}'));
 assert.ok(group.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(group.includes('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,'));
 assert.ok(group.includes('asset:first.asset,kind:first.kind,items:preflight184.items}'));
});
test('v123 repo keeps private authenticated raw uploads and no public asset URLs',()=>{
 const api=read('../../backend/app/main.py');
 assert.ok(api.includes("async def send_group_media_raw("));
 assert.ok(api.includes("request.stream()"));
 assert.ok(api.includes("user: Identity = Depends(authenticated_user)"));
 assert.ok(uploader.includes("Authorization:'Bearer '+token"));
 assert.ok(!uploader.includes('SUPABASE_SERVICE_ROLE'));
 assert.ok(!uploader.includes('getPublicUrl'));
});
test('v123 helper has no network, environment or persistence privileges',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'process.env',
  'setTimeout(', 'service_role','ImagePicker.launch']){
  assert.ok(!helper.includes(bad),bad);
 }
});
test('v123 changed TypeScript and TSX sources have no parser diagnostics',()=>{
 for(const [name,source,kind] of [
  ['galleryPilot123.ts',helper,ts.ScriptKind.TS],
  ['groupMediaValidation.ts',val,ts.ScriptKind.TS],
  ['groupMedia.ts',uploader,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
