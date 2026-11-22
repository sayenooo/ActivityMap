import {privateGroupPhotoSource124} from './groupPhotoViewer124.ts';

/**
 * v189: private grid data for photos already authorized and visible in the
 * current loaded group history. The caller must pass visibleGroupPhotos124 IDs.
 * No network access, no older-history lookup, no public URL, no persistence.
 */
export type GroupPhotoGridItem189={
  id:string;
  index:number;
  total:number;
  source:{uri:string;headers:{Authorization:string}};
};

export function groupPhotoGrid189(
  visibleIds:readonly string[]|null|undefined,
  baseUrl:string,
  activityId:string|undefined,
  authToken:string|undefined,
):GroupPhotoGridItem189[]{
  if(!Array.isArray(visibleIds)||visibleIds.length===0||visibleIds.length>100||
     new Set(visibleIds).size!==visibleIds.length||!activityId||!authToken)return [];
  const items:GroupPhotoGridItem189[]=[];
  for(let i=0;i<visibleIds.length;i++){
    const id=visibleIds[i];
    const source=privateGroupPhotoSource124(baseUrl,activityId,id,authToken);
    // Fail the whole grid closed if one URI or source credential is invalid.
    if(!source)return [];
    items.push({id,index:i,total:visibleIds.length,source});
  }
  return items;
}
