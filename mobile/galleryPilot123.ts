import {galleryAssetKind,galleryVideoMime,isValidGroupMedia,sizeWithinLimit} from './groupMediaValidation.ts';

type PilotAsset123 = {
  uri?: unknown;type?: string|null;mimeType?: string|null;
  fileName?: string|null;fileSize?: number|null;
};
type PilotDecision123 = {ok:true;kind:'photo'|'video'} | {ok:false;reason:string};

/**
 * Fast preview checks before opening a native upload. Actual File.size and
 * server size/content/authorization checks still run during upload.
 * No network, no permissions, no sensitive file paths in diagnostics.
 */
export function galleryPilotPreflight123(
 asset:PilotAsset123|null|undefined,allowPhotos:boolean,allowVideos:boolean,
):PilotDecision123 {
 if(!asset||typeof asset.uri!=='string'||!asset.uri.startsWith('file://'))
   return {ok:false,reason:'The selected file is unavailable. Choose a local photo or video.'};
 if(asset.type!=='image'&&asset.type!=='video')
   return {ok:false,reason:'Choose a photo or an MOV/MP4 video.'};
 const kind=galleryAssetKind(asset.type,asset.mimeType,asset.fileName,asset.uri);
 if(kind==='photo'&&!allowPhotos)return {ok:false,reason:'Photos are disabled in this group.'};
 if(kind==='video'&&!allowVideos)return {ok:false,reason:'Videos are disabled in this group.'};
 if(kind==='video'&&!galleryVideoMime(asset.mimeType,asset.fileName,asset.uri))
   return {ok:false,reason:'Only MOV and MP4 videos are supported.'};
 const size=asset.fileSize;
 if(size!=null && (!Number.isFinite(size)||size<128))
   return {ok:false,reason:'The selected file is empty or unavailable.'};
 if(size!=null && !sizeWithinLimit(size,kind))
   return {ok:false,reason:kind==='video'
     ?'This video exceeds 15 MB. Choose a shorter clip.'
     :'This photo exceeds 40 MB. Choose a smaller photo.'};
 return {ok:true,kind};
}

/** Reject unverified server uploads, without silently re-sending anything. */
export function confirmedGroupUpload123(
 response:unknown,expectedKind:'photo'|'video',
):boolean {
 if(!response||typeof response!=='object'||Array.isArray(response))return false;
 const record=response as Record<string,unknown>;
 if(typeof record.id!=='string'||!isUuid123(record.id))return false;
 if(!isValidGroupMedia(record.media))return false;
 return record.media.kind===expectedKind&&
   (record.media.status==='visible'||record.media.status==='pending');
}
function isUuid123(value:string):boolean{
 return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
