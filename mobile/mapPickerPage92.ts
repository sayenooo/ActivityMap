import {browsableMapPins} from './mapPinBrowser40.ts';
import {mapQuickPage91} from './mapQuickPicker91.ts';
import type {ActivityWithCoordinates} from './mapNavigation.ts';

/**
 * v92: jump directly to the first visible pin on the adjacent page.
 * Never wrap, guess a missing event, or use events outside the current
 * Explore filter/favorites/search results.
 */
export function mapPickerPageTarget92<T extends ActivityWithCoordinates>(
  filteredResults:readonly T[],
  focusedId:string|null,
  direction:-1|1,
  pageSize=5,
):string|null{
  if(direction!==-1&&direction!==1)return null;
  const current=mapQuickPage91(filteredResults,focusedId,pageSize);
  if(!current.pages)return null;
  const target=current.page+direction;
  if(target<1||target>current.pages)return null;
  // Reuse v40 coordinate and duplicate-ID validation on current results.
  const pins=browsableMapPins(filteredResults);
  const first= pins[(target-1)*pageSize];
  return first?.id??null;
}
