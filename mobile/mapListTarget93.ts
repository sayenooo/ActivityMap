import {hasValidActivityCoordinates} from './mapNavigation.ts';
import type {ActivityWithCoordinates} from './mapNavigation.ts';

export type MapListTarget93={id:string;index:number;visibleLimit:number};

/**
 * v93: take a selected map pin to the already-filtered Explore List.
 * Never fetch, join, invent a result, or focus a filtered-out activity.
 */
export function mapListTarget93<T extends ActivityWithCoordinates>(
  filteredResults:readonly T[],
  focusedId:string|null,
  pageSize=20,
):MapListTarget93|null{
  if(!Array.isArray(filteredResults)||typeof focusedId!=='string'||
    !focusedId.trim()||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>100){
    return null;
  }
  const index=filteredResults.findIndex(item=>
    item?.id===focusedId&&hasValidActivityCoordinates(item));
  if(index<0)return null;
  return {
    id:filteredResults[index].id,
    index,
    visibleLimit:Math.ceil((index+1)/pageSize)*pageSize,
  };
}
