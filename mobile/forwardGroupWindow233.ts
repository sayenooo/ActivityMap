/** Proposal v300: only ACTIVE activities before scheduled end may be
 * offered as group Forward targets. The API remains the access authority. */
import {chatWindowOpen119} from './chatWindow119.ts';
import type {ChatWindowActivity119} from './chatWindow119.ts';
export function forwardGroupWritable233(
 activity:ChatWindowActivity119|null|undefined,now=Date.now(),
):boolean{
 return !!activity && activity.status==='ACTIVE' &&
   chatWindowOpen119(activity,now);
}
