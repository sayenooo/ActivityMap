/** v281: the message context menu must be driven by CURRENT loaded history.
 * A long press captures a snapshot; a poll can then edit, delete, or evict
 * that row. Never present stale text/actions for the captured copy.
 *
 * This helper does not fetch missing history, expose optimistic local rows,
 * restore a removed message, or change a user's current draft.
 */
export type MenuMessage281={
  id:string;sender_id:string;sent_at:string;deleted_at?:string|null;
};
export function currentLoadedMenu281<T extends MenuMessage281>(
  selected:T|null|undefined,
  loaded:ReadonlyMap<string,T>|null|undefined,
  sameSession:unknown,
):T|null{
  if(sameSession!==true||!selected||
     typeof selected.id!=='string'||selected.id.length===0||
     selected.id.startsWith('local-')||
     typeof selected.sender_id!=='string'||selected.sender_id.length===0||
     typeof selected.sent_at!=='string'||selected.sent_at.length===0||
     !loaded||typeof loaded.get!=='function')return null;
  const current=loaded.get(selected.id);
  if(!current||current.id!==selected.id||
     current.sender_id!==selected.sender_id||
     current.sent_at!==selected.sent_at||!!current.deleted_at)return null;
  return current;
}
