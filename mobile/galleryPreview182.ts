/** ActivityMap v182: safe, local-only gallery preview labels.
 * Never copy an untrusted picker URI, signed URL, or absolute path into UI text.
 * This helper does not open media, access Photos permissions or initiate upload.
 */
export type GalleryPreviewAsset182={
  fileName?:unknown; fileSize?:unknown; duration?:unknown;
};
export type GalleryPreviewInfo182={
  title:string; details:string; mediaLabel:'Photo'|'Video';
};
function safeName182(input:unknown):string{
  if(typeof input!=='string')return '';
  // Never display path separators, private absolute paths or control characters.
  if(input.length>200)return '';
  const normalized=input.normalize('NFKC').trim();
  if(/[\\/\x00-\x1f\x7f-\x9f]/u.test(normalized))return '';
  if(!normalized||normalized==='.'||normalized==='..')return '';
  const plain=Array.from(normalized);
  return plain.length>46?plain.slice(0,45).join('')+'…':normalized;
}
export function galleryPreviewDetails182(
  asset:GalleryPreviewAsset182|null|undefined,kind:'photo'|'video',
):GalleryPreviewInfo182{
  const mediaLabel=kind==='video'?'Video':'Photo';
  const title=safeName182(asset?.fileName)||mediaLabel;
  const parts:string[]=[mediaLabel];
  if(typeof asset?.fileSize==='number'&&Number.isFinite(asset.fileSize)&&asset.fileSize>=0){
    const size=asset.fileSize;
    parts.push(size>=1000000?`${(size/1000000).toFixed(1)} MB`:
      size>=1000?`${Math.round(size/1000)} KB`:`${Math.round(size)} B`);
  }
  if(kind==='video'&&typeof asset?.duration==='number'&&
    Number.isFinite(asset.duration)&&asset.duration>=0&&asset.duration<3600000){
    const sec=Math.round(asset.duration/1000);
    parts.push(`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`);
  }
  return {title,mediaLabel,details:parts.join(' · ')};
}
