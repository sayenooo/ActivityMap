/**
 * ActivityMap v124 — bounded local photo gallery.
 *
 * Only already-loaded, server-visible group photos are eligible. This module
 * never fetches, guesses older history, alters RLS, or persists chat media.
 */
export type GroupPhotoRow124 = {
  id?: string | null;
  deleted_at?: string | null;
  media?: {kind?: string;status?: string} | null;
};
const UUID124=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function visibleGroupPhotos124(rows:readonly GroupPhotoRow124[] | null | undefined):string[]{
  if(!Array.isArray(rows))return [];
  const ids:string[]=[];
  const seen=new Set<string>();
  for(const row of rows.slice(0,100)){
    if(!row || typeof row.id!=='string' || !UUID124.test(row.id) ||
      !!row.deleted_at || row.media?.kind!=='photo' || row.media.status!=='visible' ||
      seen.has(row.id))continue;
    seen.add(row.id);
    ids.push(row.id);
  }
  return ids;
}
export type PhotoPosition124 = {
  index:number;total:number;previousId:string|null;nextId:string|null;
};
export function photoPosition124(
  ids:readonly string[],selectedId:string|null|undefined,
):PhotoPosition124|null{
  if(!Array.isArray(ids)||ids.length===0||ids.length>100||
      typeof selectedId!=='string'||!UUID124.test(selectedId))return null;
  const index=ids.indexOf(selectedId);
  if(index<0)return null;
  return {index,total:ids.length,
    previousId:index>0?ids[index-1]:null,
    nextId:index+1<ids.length?ids[index+1]:null};
}
/** The bearer credential is a request header — never a public or signed URL. */
export function privateGroupPhotoSource124(
  baseUrl:string,activityId:string,messageId:string,token:string,
):{uri:string;headers:{Authorization:string}}|null{
  if(!UUID124.test(activityId)||!UUID124.test(messageId)||
     typeof token!=='string'||!token.trim()||/\s/.test(token))return null;
  try{
    const base=new URL(baseUrl);
    if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||
      !base.hostname)return null;
    const origin=base.href.replace(/\/$/,'');
    return {
      uri:`${origin}/api/v1/activities/${encodeURIComponent(activityId)}/media/${encodeURIComponent(messageId)}`,
      headers:{Authorization:`Bearer ${token}`},
    };
  }catch{return null;}
}
