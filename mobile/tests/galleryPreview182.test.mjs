import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {galleryPreviewDetails182} from '../galleryPreview182.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../galleryPreview182.ts');
const beforePreview=screen.slice(screen.indexOf('  async function chooseGroupUpload(){'),
  screen.indexOf('  async function sendStagedGallery182(){'));
const send=screen.slice(screen.indexOf('  async function sendStagedGallery182(){'),
  screen.indexOf('  function confirmGalleryPilot123(){'));

test('v182 photo metadata never exposes local/private paths',()=>{
  assert.deepEqual(galleryPreviewDetails182({fileName:'IMG_05.jpeg',fileSize:1230000},'photo'),
    {title:'IMG_05.jpeg',mediaLabel:'Photo',details:'Photo · 1.2 MB'});
  for(const fileName of ['file:///private/IMG.jpg','folder/IMG.jpg','folder\\IMG.jpg',
    '/var/mobile/secret.jpg','folder／secret.jpg',null,undefined]){
    const details=galleryPreviewDetails182({fileName,fileSize:8000},'photo');
    assert.equal(details.title,'Photo',String(fileName));
    assert.ok(!details.details.includes('private'));
  }
});
test('v182 video information is local only and gives a truthful no-thumbnail state',()=>{
  const meta=galleryPreviewDetails182({fileName:'clip.mp4',fileSize:1500000,duration:9000},'video');
  assert.deepEqual(meta,{title:'clip.mp4',mediaLabel:'Video',details:'Video · 1.5 MB · 0:09'});
  assert.ok(screen.includes('Video selected · Playback preview not available'));
  assert.ok(screen.includes("selectedGalleryItem184?.kind==='video'?'▶':'▣'"));
});
test('v182 unknown or malformed picker metadata fails gracefully',()=>{
  for(const value of [null,undefined,{},42]){
    const m=galleryPreviewDetails182(value,'photo');
    assert.equal(m.title,'Photo');
    assert.equal(m.details,'Photo');
  }
  const big=galleryPreviewDetails182({fileName:'x'.repeat(100),fileSize:NaN},'photo');
  assert.ok(Array.from(big.title).length<=46);
  assert.equal(big.details,'Photo');
});
test('v182 a gallery selection is staged, never silently sent to the group',()=>{
  assert.ok(beforePreview.includes('ImagePicker.launchImageLibraryAsync({'));
  assert.ok(beforePreview.includes('if(picked.canceled||!picked.assets?.[0])return;'));
  assert.ok(beforePreview.includes('gallerySelection184(picked.assets,'));
  assert.match(beforePreview,/setStagedGallery182\(\{\.\.\.owner123,sessionRevision212:startedRevision212,\s*asset:first\.asset,kind:first\.kind,items:preflight184\.items\}\)/);
  assert.ok(!beforePreview.includes('await onUploadMedia('));
  assert.ok(screen.includes('visible={stagedGalleryVisible182}'));
  assert.ok(screen.includes('accessibilityLabel="Cancel selected attachment"'));
  assert.ok(screen.includes('accessibilityLabel="Send selected attachment"'));
  assert.ok(screen.includes('onPress={()=>void sendStagedGallery182()}'));
});
test('v182 a second explicit Send is locked before upload begins',()=>{
  assert.ok(send.includes('uploadLockedNow212()||uploadBusy||busy'));
  assert.ok(send.includes('uploadInFlight123.current={revision:startedRevision212,active:true};'));
  assert.ok(send.indexOf('uploadInFlight123.current={revision:startedRevision212,active:true};')<
    send.indexOf('await onUploadMedia(item.asset,stillAuthorized327)'));
  assert.ok(send.includes('uploadInFlight123.current={revision:startedRevision212,active:false};'));
});
test('v182 permissions and authenticated chat are rechecked at Send time',()=>{
  assert.ok(send.includes("chat.status!=='ACTIVE'"));
  assert.ok(send.includes('selection.activityId!==activityId||selection.authToken!==authToken'));
  assert.ok(send.includes('groupSettings?.allow_photos===true,groupSettings?.allow_videos===true'));
  assert.ok(send.includes('if(!check.ok||check.kind!==item.kind)'));
  assert.ok(send.includes('currentActivityId:galleryOwner123.current.activityId'));
  assert.ok(send.includes('currentAuthToken:galleryOwner123.current.authToken'));
  assert.ok(screen.includes("[activityId,userId,authToken,isForeground,chat.status]);"));
  assert.ok(screen.includes('stagedGallery182.sessionRevision212===gallerySession212.current.revision'));
  assert.ok(screen.includes("useEffect(()=>{if(chat.status!=='ACTIVE')setStagedGallery182(null);},[chat.status])"));
});
test('v182 ambiguous failures never auto-retry, preserving old authenticated uploader',()=>{
  assert.ok(send.includes('setStagedGallery182(null);'));
  assert.ok(!send.includes('setTimeout('));
  assert.ok(!send.includes('retryUpload('));
  assert.ok(screen.includes('Upload status unknown. Check the chat before trying again.'));
  assert.ok(read('../groupMedia.ts').includes('confirmedGroupUpload123(result,media.kind)'));
  assert.ok(read('../groupMedia.ts').includes("body:media.file,signal:controller.signal"));
  assert.ok(screen.includes('const MEDIA_UPLOADS_PAUSED = true;'));
});
test('v182 small-iPhone layout and visible send feedback are accessible',()=>{
  assert.ok(screen.includes('useWindowDimensions()'));
  assert.ok(screen.includes('Math.min(260,Math.max(130,galleryWindowHeight182*0.32))'));
  assert.ok(screen.includes("maxHeight:'90%'"));
  assert.ok(screen.includes('accessibilityLiveRegion="polite"'));
  assert.ok(screen.includes('accessibilityLabel="Dismiss gallery notice"'));
  assert.ok(screen.includes("'Upload confirmed. Media may be waiting for group review.'"));
});
test('v182 gallery source and UI parse as TS and TSX',()=>{
  for(const [name,source,kind] of [
    ['galleryPreview182.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
