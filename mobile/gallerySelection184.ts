import {galleryPilotPreflight123} from './galleryPilot123.ts';

export const GALLERY_BATCH_LIMIT184=4;
export type GalleryAsset184={
  uri?:unknown;type?:string|null;mimeType?:string|null;
  fileName?:string|null;fileSize?:number|null;
};
export type GalleryItem184<T extends GalleryAsset184>={asset:T;kind:'photo'|'video'};
export type GallerySelection184<T extends GalleryAsset184>=
  |{ok:true;items:GalleryItem184<T>[]}
  |{ok:false;reason:string};

/** Validate ALL locally selected items before preview; do not upload anything.
 * A failed batch must not stage a partially valid subset. Only file:// URIs
 * accepted by the existing upload preflight are allowed. Preserve picker order.
 */
export function gallerySelection184<T extends GalleryAsset184>(
  assets:readonly T[]|null|undefined,allowPhotos:boolean,allowVideos:boolean,
):GallerySelection184<T>{
  if(!Array.isArray(assets)||assets.length===0)
    return {ok:false,reason:'Choose a photo or video first.'};
  if(assets.length>GALLERY_BATCH_LIMIT184)
    return {ok:false,reason:'Choose up to 4 photos or videos at a time.'};
  const items:GalleryItem184<T>[]=[];
  const uris=new Set<string>();
  for(const asset of assets){
    const result=galleryPilotPreflight123(asset,allowPhotos,allowVideos);
    if(!result.ok)return {ok:false,reason:result.reason};
    if(typeof asset.uri!=='string'||uris.has(asset.uri))
      return {ok:false,reason:'The selected files contain a duplicate. Choose again.'};
    uris.add(asset.uri);
    items.push({asset,kind:result.kind});
  }
  return {ok:true,items};
}

/** Remove a staged asset only by index; never modify the user's Photos library. */
export function removeStagedGallery184<T>(items:readonly T[],index:number):T[]{
  if(!Array.isArray(items)||!Number.isInteger(index)||index<0||index>=items.length)
    return [...items];
  return items.filter((_,i)=>i!==index);
}
