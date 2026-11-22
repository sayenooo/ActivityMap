/** v200: reply composition in an authorized ActivityMap group.
 * The parent already supplies only server-loaded messages for this scope.
 * Never infer a deleted/absent target from an optimistic bubble.
 */
export type GroupReply200={
  id?:unknown;
  deleted_at?:unknown;
  sender_id?:unknown;
};

export type GroupReplyState200<T>={
  status:'none'|'ready'|'unavailable';
  target:T|null;
};

export function groupReplyState200<T extends GroupReply200>(
  selected:GroupReply200|null|undefined,
  confirmed:readonly T[]|null|undefined,
):GroupReplyState200<T>{
  if(!selected)return {status:'none',target:null};
  const id=selected.id;
  if(typeof id!=='string'||id.length===0||id.length>128||
    id.startsWith('local-')||!Array.isArray(confirmed))
    return {status:'unavailable',target:null};
  const found=confirmed.find(row=>row&&row.id===id);
  if(!found||found.deleted_at||
    typeof found.sender_id!=='string'||!found.sender_id)
    return {status:'unavailable',target:null};
  return {status:'ready',target:found};
}
