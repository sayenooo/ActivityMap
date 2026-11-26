import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {GALLERY_BATCH_LIMIT184,gallerySelection184,removeStagedGallery184}
  from '../gallerySelection184.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const source=read('../gallerySelection184.ts');
const photo=(i)=>({uri:`file:///tmp/photo-${i}.jpg`,type:'image',
  mimeType:'image/jpeg',fileName:`IMG-${i}.jpg`,fileSize:200000});
const video=(i)=>({uri:`file:///tmp/clip-${i}.mp4`,type:'video',
  mimeType:'video/mp4',fileName:`clip-${i}.mp4`,fileSize:900000});
const picker=chat.slice(chat.indexOf('  async function chooseGroupUpload(){'),
  chat.indexOf('  async function sendStagedGallery182(){'));
const send=chat.slice(chat.indexOf('  async function sendStagedGallery182(){'),
  chat.indexOf('  function confirmGalleryPilot123(){'));
const modal=chat.slice(chat.indexOf('    <Modal visible={stagedGalleryVisible182}'),
  chat.indexOf('    <Modal visible={!!photoSource124}'));

test('v184 native picker supports ordered 4-file selection without new permissions',()=>{
 assert.equal(GALLERY_BATCH_LIMIT184,4);
 assert.ok(picker.includes('allowsMultipleSelection:true,selectionLimit:GALLERY_BATCH_LIMIT184'));
 assert.ok(picker.includes('orderedSelection:true'));
 assert.ok(picker.includes('allowsEditing:false'));
 assert.ok(picker.includes('ImagePicker.launchImageLibraryAsync'));
 assert.ok(!picker.includes('await onUploadMedia('));
});

test('v184 staging preserves selected photo/video order, without network access',()=>{
 const selected=[photo(1),video(2),photo(3)];
 const result=gallerySelection184(selected,true,true);
 assert.equal(result.ok,true);
 if(result.ok){
  assert.deepEqual(result.items.map(x=>x.asset.uri),selected.map(x=>x.uri));
  assert.deepEqual(result.items.map(x=>x.kind),['photo','video','photo']);
 }
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('api('));
 assert.ok(!source.includes('ImagePicker.launchImageLibraryAsync'));
});

test('v184 selection is all-or-nothing and bounded',()=>{
 assert.equal(gallerySelection184([],true,true).ok,false);
 assert.equal(gallerySelection184(null,true,true).ok,false);
 assert.equal(gallerySelection184([photo(1),photo(2),photo(3),photo(4)],true,true).ok,true);
 const tooMany=gallerySelection184([photo(1),photo(2),photo(3),photo(4),photo(5)],true,true);
 assert.equal(tooMany.ok,false);
 if(!tooMany.ok)assert.match(tooMany.reason,/up to 4/i);
 const withInvalid=gallerySelection184([photo(1),{...photo(2),uri:'https://evil.org/x.jpg'}],true,true);
 assert.equal(withInvalid.ok,false);
 assert.equal(gallerySelection184([photo(1),photo(1)],true,true).ok,false);
});

test('v184 group photo/video permission decisions remain independent',()=>{
 assert.equal(gallerySelection184([photo(1)],false,true).ok,false);
 assert.equal(gallerySelection184([video(1)],true,false).ok,false);
 assert.equal(gallerySelection184([photo(1),video(1)],true,false).ok,false);
 assert.equal(gallerySelection184([photo(1),video(1)],true,true).ok,true);
});

test('v184 any oversized file rejects the entire staged selection',()=>{
 const tooLarge={...video(1),fileSize:16000000};
 assert.equal(gallerySelection184([photo(1),tooLarge],true,true).ok,false);
 assert.equal(gallerySelection184([photo(1),{...photo(2),fileSize:41000000}],true,true).ok,false);
});

test('v184 local removal never mutates the device or the original selection',()=>{
 const items=[photo(1),photo(2),photo(3)];
 const reduced=removeStagedGallery184(items,1);
 assert.deepEqual(reduced.map(x=>x.uri),[items[0].uri,items[2].uri]);
 assert.equal(items.length,3);
 for(const index of [-1,NaN,1.2,99]){
  assert.deepEqual(removeStagedGallery184(items,index),items);
 }
});

test('v184 preview shows numbered thumbnails, remove action, Send count and Cancel',()=>{
 assert.ok(modal.includes('styles.galleryThumbnails184'));
 assert.ok(modal.includes('Preview attachment'));
 assert.ok(modal.includes('Remove attachment'));
 assert.ok(modal.includes('selectStagedGallery184(index)'));
 assert.ok(modal.includes('removeSelectedGallery184(index)'));
 assert.ok(modal.includes('Send ${stagedGallery182?.items.length??0} attachments'));
 assert.ok(modal.includes('accessibilityLabel="Cancel selected attachment"'));
 assert.ok(modal.includes('accessibilityLabel="Send selected attachment"'));
});

test('v184 Send uploads only after confirmation, sequentially and with revalidation',()=>{
 assert.ok(send.includes('const checkBatch=gallerySelection184('));
 assert.ok(send.includes('uploadInFlight123.current={revision:startedRevision212,active:true};'));
 assert.ok(send.includes('for(const item of selection.items)'));
 assert.ok(send.includes('if(!isCurrent184())return;'));
 assert.ok(send.includes("galleryRuntime184.current.status!=='ACTIVE'"));
 assert.ok(send.includes('galleryRuntime184.current.allowPhotos,galleryRuntime184.current.allowVideos'));
 assert.ok(send.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(send.includes('confirmed184+=1;'));
 assert.ok(send.includes('if(isCurrent184())setGalleryProgress184(confirmed184)'));
 assert.ok(send.indexOf('uploadInFlight123.current={revision:startedRevision212,active:true};')<
  send.indexOf('await onUploadMedia(item.asset,stillAuthorized327)'));
});

test('v184 ambiguous partial sends stop without blind reupload or retry',()=>{
 assert.ok(send.includes('setStagedGallery182(null);'));
 assert.ok(send.includes('Remaining attachments were not sent'));
 assert.ok(send.includes('Check the chat before trying again.'));
 assert.ok(!send.includes('retryUpload('));
 assert.ok(!send.includes('setInterval('));
 assert.ok(!send.includes('Promise.all('));
 assert.ok(chat.includes('const MEDIA_UPLOADS_PAUSED = true;'));
});

test('v184 helper and chat still parse',()=>{
 for(const [name,code,kind] of [
  ['gallerySelection184.ts',source,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX]]){
  const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
