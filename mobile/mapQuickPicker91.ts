import {browsableMapPins} from './mapPinBrowser40.ts';
import type {ActivityWithCoordinates} from './mapNavigation.ts';

export type MapQuickPage91<T>={
  items:T[];
  total:number;
  page:number;
  pages:number;
  startIndex:number;
  focusedIndex:number;
};

/**
 * v91: a bounded, screen-reader-friendly row over ONLY already filtered
 * pins. A different focused pin changes the visible page, never the
 * discoverable source, map API, favorites, or participation.
 */
export function mapQuickPage91<T extends ActivityWithCoordinates>(
  filteredResults:readonly T[]|unknown,
  focusedId:string|null,
  pageSize=5,
):MapQuickPage91<T>{
  const empty:MapQuickPage91<T>={items:[],total:0,page:0,pages:0,startIndex:0,focusedIndex:-1};
  if(!Array.isArray(filteredResults)||!Number.isSafeInteger(pageSize)||
    pageSize<1||pageSize>8)return empty;
  const pins=browsableMapPins(filteredResults as T[]);
  if(!pins.length)return empty;
  const focusedIndex=typeof focusedId==='string'&&focusedId.length>0?
    pins.findIndex(pin=>pin.id===focusedId):-1;
  const pageIndex=focusedIndex>=0?Math.floor(focusedIndex/pageSize):0;
  const startIndex=pageIndex*pageSize;
  return {
    items:pins.slice(startIndex,startIndex+pageSize),
    total:pins.length,
    page:pageIndex+1,
    pages:Math.ceil(pins.length/pageSize),
    startIndex,
    focusedIndex,
  };
}
