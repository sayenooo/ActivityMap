/** Pure client media validation; no Expo or React Native imports in Node tests. */
export type GroupMedia = {kind:'photo'|'video';status:'visible'|'pending'|'removed'};
export type GroupSettings = {
 can_manage:boolean;allow_photos:boolean;allow_videos:boolean;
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
   size<=(kind==='photo'?3000000:15000000));
}

/** Resolve iOS MOV and MP4 even when PHPicker supplies no mimeType. */
export function galleryVideoMime(mimeType:string|null|undefined,fileName:string|null|undefined,uri:string):'video/mp4'|'video/quicktime'|null {
  // The picker URI is the EXPORTED file, while fileName can describe an original MOV.
  const paths=[uri.split('?')[0]||'',fileName||''];
  for(const path of paths){
    if(/\.mov$/i.test(path))return 'video/quicktime';
    if(/\.mp4$/i.test(path))return 'video/mp4';
  }
  if(mimeType==='video/quicktime')return 'video/quicktime';
  if(mimeType==='video/mp4')return 'video/mp4';
  return null;
}
/** Exact media kind (don't treat a video with absent type as an image). */
export function galleryAssetKind(type:string|null|undefined,mimeType:string|null|undefined,fileName:string|null|undefined,uri:string):'photo'|'video'{
  if(type==='video'||(type!=='image'&&galleryVideoMime(mimeType,fileName,uri)))return 'video';
  return 'photo';
}
