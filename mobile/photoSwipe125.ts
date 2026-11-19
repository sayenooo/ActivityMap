/**
 * ActivityMap v125 — bounded, gesture-only navigation inside the private
 * group photo viewer. The caller supplies the already-authorized neighbors;
 * this helper never creates URLs or searches chat history.
 */
import type {PhotoPosition124} from './groupPhotoViewer124';

export type PhotoTouchPoint125 = {x:number;y:number};

/** Left swipe → next; right swipe → previous. Ignore taps and vertical scrolls. */
export function photoSwipeTarget125(
  position:PhotoPosition124|null,
  start:PhotoTouchPoint125|null|undefined,
  end:PhotoTouchPoint125|null|undefined,
):string|null{
  if(!position||!start||!end||
    !Number.isFinite(start.x)||!Number.isFinite(start.y)||
    !Number.isFinite(end.x)||!Number.isFinite(end.y))return null;
  const dx=end.x-start.x;
  const dy=end.y-start.y;
  // A deliberate horizontal gesture, not a tap, diagonal flick or pan.
  if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.5)return null;
  return dx<0?position.nextId:position.previousId;
}
