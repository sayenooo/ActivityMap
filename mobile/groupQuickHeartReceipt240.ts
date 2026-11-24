/**
 * v240: the group API toggles a reaction, including ❤️. A successful POST
 * followed by a failed history GET must not make a quick gesture remove that
 * acknowledged heart again. This records only acknowledgement IDs, not
 * fabricated server reaction counts, and expires across chat revisions.
 */
export type QuickHeartReceipt240={revision:number;ids:readonly string[]};
const MAX_RECEIPTS240=100;
const valid240=(revision:unknown,id:unknown):id is string=>
  typeof revision==='number'&&Number.isSafeInteger(revision)&&revision>=0&&
  typeof id==='string'&&id.length>0&&id.length<=128&&!id.startsWith('local-');

export function quickHeartAcknowledged240(
  record:QuickHeartReceipt240,revision:number,id:unknown,
):boolean{
  return valid240(revision,id)&&record.revision===revision&&record.ids.includes(id);
}

export function acknowledgeQuickHeart240(
  record:QuickHeartReceipt240,revision:number,id:unknown,
):QuickHeartReceipt240{
  if(!valid240(revision,id))return record;
  if(quickHeartAcknowledged240(record,revision,id))return record;
  const current=record.revision===revision?record.ids:[];
  return {revision,ids:[...current,id].slice(-MAX_RECEIPTS240)};
}

/** An explicitly chosen reaction may replace/remove ❤️; do not restrict it. */
export function clearQuickHeartReceipt240(
  record:QuickHeartReceipt240,revision:number,id:unknown,
):QuickHeartReceipt240{
  if(!quickHeartAcknowledged240(record,revision,id))return record;
  return {revision,ids:record.ids.filter(current=>current!==id)};
}
