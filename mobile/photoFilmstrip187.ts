import {photoPosition124} from './groupPhotoViewer124.ts';

export type PhotoFilmstripItem187={
  id:string;
  index:number;
  total:number;
  selected:boolean;
};

/**
 * Only already-visible, authorized photo IDs from the caller's loaded thread.
 * Show at most five thumbnails near the selected photo. Never fetch old pages,
 * infer missing IDs, or turn a pending/removed photo into a public URL.
 */
export function photoFilmstrip187(
  visibleIds:readonly string[]|null|undefined,
  selectedId:string|null|undefined,
  limit=5,
):PhotoFilmstripItem187[]{
  if(!Array.isArray(visibleIds))return [];
  const position=photoPosition124(visibleIds,selectedId);
  if(!position)return [];
  const count=Number.isInteger(limit)&&limit>=1?Math.min(limit,5):5;
  const start=Math.min(
    Math.max(0,position.index-Math.floor(count/2)),
    Math.max(0,visibleIds.length-count),
  );
  return visibleIds.slice(start,start+count).map((id,relative)=>({
    id,index:start+relative,total:position.total,selected:id===selectedId,
  }));
}
