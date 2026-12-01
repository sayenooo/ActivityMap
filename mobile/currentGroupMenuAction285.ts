import {currentLoadedMenu281} from './currentLoadedMenu281.ts';
import type {MenuMessage281} from './currentLoadedMenu281.ts';

/** v285: a group menu action must use the exact message from the LAST
 * committed, foreground history and the current long-press opening.
 * A stale callback can survive another menu, A -> B -> A, or a group poll.
 */
export type GroupMenuTicket285={
  scope:string;revision:number;messageId:string;
};
export type CommittedGroupMenu285<T extends MenuMessage281>={
  scope:string;revision:number;
  ticket:GroupMenuTicket285|null;
  rows:ReadonlyMap<string,T>;
};
export function currentGroupMenuAction285<T extends MenuMessage281>(
  requested:T|null|undefined,
  committed:CommittedGroupMenu285<T>|null|undefined,
  renderedScope:unknown,
  renderedRevision:unknown,
  renderedTicket:GroupMenuTicket285|null|undefined,
  foreground:unknown,
):T|null{
  if(foreground!==true||typeof renderedScope!=='string'||!renderedScope||
     typeof renderedRevision!=='number'||
     !Number.isSafeInteger(renderedRevision)||renderedRevision<0||
     !committed||committed.scope!==renderedScope||
     committed.revision!==renderedRevision||
     !renderedTicket||renderedTicket!==committed.ticket||
     renderedTicket.scope!==renderedScope||
     renderedTicket.revision!==renderedRevision||
     !requested||renderedTicket.messageId!==requested.id)return null;
  return currentLoadedMenu281(requested,committed.rows,true);
}
