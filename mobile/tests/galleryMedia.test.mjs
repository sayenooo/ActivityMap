import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryAssetKind,galleryVideoMime,sourcePhotoMime,sizeWithinLimit} from '../groupMediaValidation.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('ordinary iPhone JPEG/PNG photos go straight to native File without conversion',()=>{
 assert.equal(sourcePhotoMime('image/jpeg','IMG_2.JPG','file:///tmp/camera.jpg'),'image/jpeg');
 assert.equal(sourcePhotoMime('image/png',null,'file:///tmp/photo.png'),'image/png');
 assert.equal(sourcePhotoMime('image/jpeg','IMG_2.HEIC','file:///tmp/converted.jpeg'),'image/jpeg');
 const source=read('../groupMedia.ts');
 assert.ok(source.includes('if(nativeMime){'));
 assert.ok(source.includes("if(!sizeWithinLimit(input.size,'photo'))"));
 assert.ok(source.includes("return {file:input,mime:nativeMime,kind:'photo'}"));
 assert.ok(source.includes('prepareGalleryPhoto(asset)'));
});

test('HEIC or HEIF gallery photos convert to full-resolution JPEG without size penalty',()=>{
 assert.equal(sourcePhotoMime('image/heic','IMG.HEIC','file:///tmp/IMG.heic'),null);
 assert.equal(sourcePhotoMime('image/jpeg','IMG.HEIF','file:///tmp/cache'),null);
 assert.equal(sourcePhotoMime(null,null,'file:///tmp/unknown'),null);
 assert.equal(galleryAssetKind('image','image/heic','IMG.HEIC','file:///tmp/IMG.heic'),'photo');
 const uploader=read('../groupMedia.ts');
 assert.ok(uploader.includes("import {ImageManipulator, SaveFormat} from 'expo-image-manipulator'"));
 assert.ok(uploader.includes('ImageManipulator.manipulate(asset.uri)'));
 assert.ok(uploader.includes('format:SaveFormat.JPEG'));
 assert.ok(uploader.includes('compress:0.94'));
 assert.ok(!uploader.includes('context.resize('));
 // Do not reject at the old 3 MB product cap; only apply backend's 40 MB
 // cap to the converted native File, not a comment/description string.
 assert.ok(uploader.includes("if(!sizeWithinLimit(converted.size,'photo'))"));
 assert.ok(uploader.includes('This photo exceeds 40 MB after conversion.'));
 assert.ok(!uploader.includes('new FormData()'));
 assert.equal(sizeWithinLimit(6000000,'photo'),true);
 assert.equal(sizeWithinLimit(40000000,'photo'),true);
 assert.equal(sizeWithinLimit(40000001,'photo'),false);
 assert.equal(sizeWithinLimit(15000000,'video'),true);
 assert.equal(sizeWithinLimit(15000001,'video'),false);
});

test('regular MOV/MP4 gallery files recognized even with missing mime',()=>{
 assert.equal(galleryVideoMime(null,'clip.MOV','file:///tmp/clip.mov'),'video/quicktime');
 assert.equal(galleryVideoMime(null,'clip.MP4','file:///tmp/clip.mp4'),'video/mp4');
 assert.equal(galleryVideoMime('video/quicktime','old.mov','file:///export.mp4'),'video/mp4');
 assert.equal(galleryAssetKind(null,null,'clip.mov','file:///tmp/other'),'video');
});

test('group picker supports HEIC compatible export and iPhone medium-quality video',()=>{
 const chat=read('../ChatScreen.tsx');
 assert.ok(chat.includes("mediaTypes:['images','videos']"));
 assert.ok(chat.includes('UIImagePickerPreferredAssetRepresentationMode.Compatible'));
 assert.ok(chat.includes('VideoExportPreset.MediumQuality'));
 assert.ok(chat.includes('setStagedGallery182({...owner123,sessionRevision212:startedRevision212,'));
 assert.ok(chat.includes('asset:first.asset,kind:first.kind,items:preflight184.items}'));
 assert.ok(chat.includes('await onUploadMedia(item.asset,stillAuthorized327)'));
 assert.ok(chat.includes('accessibilityLabel="Send selected attachment"'));
});

test('server still authorizes every raw upload and never publishes public URLs',()=>{
 const uploader=read('../groupMedia.ts');
 assert.ok(uploader.includes('Authorization:\'Bearer \'+token'));
 assert.ok(uploader.includes('/media/raw'));
 assert.ok(uploader.includes('body:media.file'));
 assert.ok(!uploader.includes('SUPABASE_SERVICE_ROLE'));
 const server=read('../../backend/app/main.py');
 assert.ok(server.includes("request.stream()"));
 assert.ok(server.includes("Depends(authenticated_user)"));
});
