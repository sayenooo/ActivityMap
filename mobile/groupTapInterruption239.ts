/** v239: a text double tap needs stationary, single-finger input.
 * 14px tolerates normal jitter; scrolls, drags, pinches and malformed
 * coordinates fail closed. No reaction, storage or network side effects.
 */
const TAP_TRAVEL_PX239=14;
export function groupTapInterrupted239(dx:unknown,dy:unknown,touchCount:unknown=1):boolean{
  if(typeof dx!=='number'||!Number.isFinite(dx)||
     typeof dy!=='number'||!Number.isFinite(dy)||touchCount!==1)return true;
  return dx*dx+dy*dy>TAP_TRAVEL_PX239*TAP_TRAVEL_PX239;
}
