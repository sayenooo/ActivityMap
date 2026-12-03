import {currentLoadedMenu281} from './currentLoadedMenu281.ts';
import type {MenuMessage281} from './currentLoadedMenu281.ts';

/** v286: a swipe or draft recovery may hold an old group Reply snapshot.
 * Only the latest layout-committed server row in the same foreground
 * mutation revision may become a Reply target. This never changes drafts,
 * sends messages, or reveals unverified history.
 */
export type GroupReplyOwner286<T extends MenuMessage281>={
  scope:string;revision:number;rows:ReadonlyMap<string,T>;
};
export function currentGroupReply286<T extends MenuMessage281>(
  requested:T|null|undefined,
  owner:GroupReplyOwner286<T>|null|undefined,
  renderedScope:unknown,
  renderedRevision:unknown,
  foreground:unknown,
  writable:unknown,
):T|null{
  if(foreground!==true||writable!==true||
     typeof renderedScope!=='string'||!renderedScope||
     !Number.isSafeInteger(renderedRevision)||
     typeof renderedRevision!=='number'||renderedRevision<0||
     !owner||owner.scope!==renderedScope||
     owner.revision!==renderedRevision)return null;
  return currentLoadedMenu281(requested,owner.rows,true);
}
