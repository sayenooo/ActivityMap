import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryAssetKind,galleryVideoMime,sizeWithinLimit} from '../groupMediaValidation.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('ordinary iPhone HEIC and HEIF photos are accepted for local JPEG conversion',()=>{
 for(const mime of ['image/heic','image/heif','image/avif',null,undefined,'image/jpeg']){
   assert.equal(galleryAssetKind('image',mime,'IMG_0123.HEIC','file:///camera/IMG_0123.HEIC'),'photo');
 }
 const uploader=read('../groupMedia.ts');
 assert.ok(uploader.includes('prepareGalleryPhoto(asset)'));
 assert.ok(uploader.includes('ImageManipulator.SaveFormat.JPEG'));
 assert.ok(uploader.includes('filename=\'activity-photo.jpg\''));
});

test('iPhone image size is checked AFTER compression, not before encoding',()=>{
 const uploader=read('../groupMedia.ts');
 const section=uploader.slice(uploader.indexOf('export async function uploadGroupMedia'));
 assert.ok(section.indexOf('prepareGalleryPhoto(asset)')<section.indexOf("sizeWithinLimit(nativeFile.size,'video')"));
 assert.ok(!uploader.includes("sizeWithinLimit(asset.fileSize,kind)"));
 assert.ok(uploader.includes("for(const [edge,quality] of"));
 assert.ok(uploader.includes('context.resize('));
 assert.ok(uploader.includes('compress:quality'));
 assert.equal(sizeWithinLimit(4000000,'photo'),false);
});

test('MOV/MP4 from normal iPhone gallery resolves even if MIME metadata is missing',()=>{
 assert.equal(galleryVideoMime(null,'IMG_1048.MOV','file:///tmp/123'), 'video/quicktime');
 assert.equal(galleryVideoMime(undefined,null,'file:///tmp/video.Mp4'), 'video/mp4');
 assert.equal(galleryVideoMime('video/quicktime',null,'file:///tmp/cache'),'video/quicktime');
 assert.equal(galleryVideoMime('video/quicktime','original.MOV','file:///cache/export.mp4'),'video/mp4');
 assert.equal(galleryVideoMime('video/mp4',null,'file:///tmp/cache'),'video/mp4');
 assert.equal(galleryVideoMime('application/octet-stream','clip.mov','file:///tmp/a'),'video/quicktime');
 assert.equal(galleryVideoMime('audio/aac','clip.aac','file:///tmp/a'),null);
 assert.equal(galleryAssetKind(null,null,'clip.mov','file:///tmp/a'),'video');
});

test('group picker asks for compatible photos and medium-quality iOS video export',()=>{
 const chat=read('../ChatScreen.tsx');
 assert.ok(chat.includes("mediaTypes:['images','videos']"));
 assert.ok(chat.includes('UIImagePickerPreferredAssetRepresentationMode.Compatible'));
 assert.ok(chat.includes('VideoExportPreset.MediumQuality'));
 assert.ok(chat.includes('onUploadMedia(asset)'));
});

test('no public media URLs or client-side bypass of server size limit',()=>{
 const uploader=read('../groupMedia.ts');
 assert.ok(uploader.includes("form.append('upload',nativeFile,filename)"));
 assert.ok(uploader.includes("Authorization:'Bearer '+token"));
 assert.ok(uploader.includes('new AbortController()'));
 assert.ok(uploader.includes("sizeWithinLimit(nativeFile.size,'video')"));
 assert.ok(!uploader.includes("base64"));
 assert.ok(!uploader.includes('SUPABASE_SERVICE_ROLE'));
});
