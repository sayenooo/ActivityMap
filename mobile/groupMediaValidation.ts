/** Pure client media validation; no Expo or React Native imports in Node tests. */
export type GroupMedia = {kind:'photo'|'video';status:'visible'|'pending'|'removed'};
export type GroupSettings = {
 can_manage:boolean;is_organizer?:boolean;allow_photos:boolean;allow_videos:boolean;
 review_media:boolean;pinned_message_id:string|null;
};
export function isValidGroupMedia(value:unknown):value is GroupMedia {
 if(!value||typeof value!=='object')return false;
 const row=value as Record<string,unknown>;
 return (row.kind==='photo'||row.kind==='video') &&
   (row.status==='visible'||row.status==='pending'||row.status==='removed');
}
export function sizeWithinLimit(size:number|undefined,kind:'photo'|'video'):boolean {
 return size===undefined||(Number.isFinite(size)&&size>=128&&
   (kind==='photo'?size<=40000000:size<=15000000));
}

/** Resolve iOS MOV and MP4 even when PHPicker supplies no mimeType. */
export function galleryVideoMime(mimeType:string|null|undefined,fileName:string|null|undefined,uri:string):'video/mp4'|'video/quicktime'|null {
  // The picker URI is the EXPORTED file, while fileName can describe an original MOV.
  // Picked URI describes the exported file; original Photos names may be
  // MOV even when a compatible MP4 was exported without a filename suffix.
  const exported=uri.split('?')[0]||'';
  if(/\.mov$/i.test(exported))return 'video/quicktime';
  if(/\.mp4$/i.test(exported))return 'video/mp4';
  if(mimeType==='video/quicktime')return 'video/quicktime';
  if(mimeType==='video/mp4')return 'video/mp4';
  if(/\.mov$/i.test(fileName||''))return 'video/quicktime';
  if(/\.mp4$/i.test(fileName||''))return 'video/mp4';
  return null;
}
/** Exact media kind (don't treat a video with absent type as an image). */
export function galleryAssetKind(type:string|null|undefined,mimeType:string|null|undefined,fileName:string|null|undefined,uri:string):'photo'|'video'{
  if(type==='video'||(type!=='image'&&galleryVideoMime(mimeType,fileName,uri)))return 'video';
  return 'photo';
}

/** Prefer the exported URI over the original Photos filename or MIME.
 * Returning null triggers on-device HEIC/HEIF conversion to JPEG. */
export function sourcePhotoMime(
 mime:string|null|undefined,fileName:string|null|undefined,uri:string,
):'image/jpeg'|'image/png'|'image/webp'|null{
 const path=uri.split('?')[0].toLowerCase();
 if(/\.(heic|heif|avif)$/.test(path))return null;
 if(/\.(jpg|jpeg)$/.test(path))return 'image/jpeg';
 // On a cached URI without an extension, trust explicit HEIC/HEIF MIME over
 // a stale original Photos filename such as IMG_123.JPG.
 if(!/\.[a-z0-9]+$/.test(path)&&
    (mime==='image/heic'||mime==='image/heif'||mime==='image/avif'))return null;
 if(/\.png$/.test(path))return 'image/png';
 if(/\.webp$/.test(path))return 'image/webp';
 const original=(fileName||'').toLowerCase();
 if(/\.(heic|heif|avif)$/.test(original))return null;
 if(/\.(jpg|jpeg)$/.test(original))return 'image/jpeg';
 if(/\.png$/.test(original))return 'image/png';
 if(/\.webp$/.test(original))return 'image/webp';
 if(mime==='image/jpeg'||mime==='image/png'||mime==='image/webp')return mime;
 return null;
}
