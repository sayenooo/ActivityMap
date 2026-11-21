/**
 * ActivityMap v137 — message-count hint shown only when reading older history.
 *
 * Compare two already-authorized, server-confirmed snapshots in the same chat.
 * The old last message must still be present in the current snapshot, so
 * history replacement, initial loading and pagination never invent arrivals.
 * This is NOT the server unread count and never changes read receipts.
 */
export type IncomingRow137={
  id:string;
  sender_id:string;
  deleted_at?:string|null;
};

function validId137(value:unknown):value is string{
  return typeof value==='string'&&value.length>0&&
    value.length<=128&&!value.startsWith('local-');
}

export function countNewIncoming137(
  previous:readonly IncomingRow137[],
  current:readonly IncomingRow137[],
  userId:unknown,
  viewingHistory:unknown,
):number{
  if(viewingHistory!==true||!Array.isArray(previous)||!Array.isArray(current)||
     !previous.length||!current.length||
     typeof userId!=='string'||userId.length===0)return 0;
  const anchor=previous[previous.length-1];
  if(!anchor||!validId137(anchor.id))return 0;
  const anchorIndex=current.findIndex(row=>row?.id===anchor.id);
  if(anchorIndex<0)return 0;
  const alreadySeen=new Set(previous.map(row=>row?.id).filter(validId137));
  let arrivals=0;
  for(let i=anchorIndex+1;i<current.length;i++){
    const row=current[i];
    if(!row||!validId137(row.id)||alreadySeen.has(row.id)||
       typeof row.sender_id!=='string'||!row.sender_id||
       row.sender_id===userId||row.deleted_at)continue;
    alreadySeen.add(row.id);
    arrivals++;
    if(arrivals>=100)return 100;
  }
  return arrivals;
}

/** 100 represents 99+ to avoid distracting triple-digit badge widths. */
export function newIncomingLabel137(count:unknown):string{
  if(typeof count!=='number'||!Number.isInteger(count)||count<=0)return '';
  return count>99?'99+':String(count);
}
