/** v233: a completed activity can still have a writable group chat during
 * the 20-hour grace period. The actual API remains the access authority. */
import {chatWindowOpen119} from './chatWindow119.ts';
import type {ChatWindowActivity119} from './chatWindow119.ts';
export function forwardGroupWritable233(
 activity:ChatWindowActivity119|null|undefined,now=Date.now(),
):boolean{
 return !!activity && (activity.status==='ACTIVE'||activity.status==='COMPLETED') &&
   chatWindowOpen119(activity,now);
}
