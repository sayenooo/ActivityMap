import {test} from 'node:test';
import assert from 'node:assert/strict';
import {photoHeaderMime328,videoHeaderMime328} from '../mediaHeader328.ts';
const bytes=(...data)=>Uint8Array.from(data);
const box=brand=>bytes(0,0,0,24,102,116,121,112,...[...brand].map(x=>x.charCodeAt(0)),0,0,0,0,0,0,0,0,0,0,0,0);
test('v328 JPEG PNG and WebP signatures recognized without filenames',()=>{
 assert.equal(photoHeaderMime328(bytes(255,216,255,224)),'image/jpeg');
 assert.equal(photoHeaderMime328(bytes(137,80,78,71,13,10,26,10)),'image/png');
 assert.equal(photoHeaderMime328(bytes(82,73,70,70,0,0,0,0,87,69,66,80)),'image/webp');
});
test('v328 incomplete headers and HEIC never claim native photo MIME',()=>{
 for(const input of [bytes(),bytes(255,216),bytes(137,80,78,71),box('heic'),box('avif')])assert.equal(photoHeaderMime328(input),null);
});
test('v328 actual MOV and MP4 major brand wins over stale picker metadata',()=>{
 assert.equal(videoHeaderMime328(box('qt  '),'video/mp4'),'video/quicktime');
 assert.equal(videoHeaderMime328(box('mp42'),'video/quicktime'),'video/mp4');
 assert.equal(videoHeaderMime328(box('isom'),null),'video/mp4');
});
test('v328 HEIF or non-container cannot be uploaded as video',()=>{
 for(const input of [bytes(255,216,255),box('heic'),box('mif1'),box('avif')])assert.equal(videoHeaderMime328(input,'video/mp4'),null);
});
test('v328 unknown ISO container brand keeps existing explicit MOV/MP4 hint',()=>{
 assert.equal(videoHeaderMime328(box('xxxx'),'video/quicktime'),'video/quicktime');
 assert.equal(videoHeaderMime328(box('xxxx'),null),null);
});
