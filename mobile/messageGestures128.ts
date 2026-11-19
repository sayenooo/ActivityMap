/**
 * v128: lightweight horizontal message gestures.
 * Right = reply (existing interaction). Left = quick heart reaction.
 * Vertical scrolling and ambiguous diagonal movements always win over gestures.
 * Authorization remains with the existing authenticated reaction/send callbacks.
 */
export type MessageSwipe128='reply'|'heart'|null;

export function messageSwipe128(
  dx:unknown,dy:unknown,
  allowReply:boolean,allowHeart:boolean,
):MessageSwipe128{
  if(typeof dx!=='number'||typeof dy!=='number'||
     !Number.isFinite(dx)||!Number.isFinite(dy))return null;
  const distance=Math.abs(dx);
  if(distance<65||Math.abs(dy)>=45||distance<Math.abs(dy)*1.6)return null;
  if(dx>=65&&allowReply)return 'reply';
  if(dx<=-65&&allowHeart)return 'heart';
  return null;
}

/** Only react to confirmed, currently present, undeleted message IDs. */
export function quickHeartAllowed128(
  message:{id?:unknown;deleted_at?:unknown}|null|undefined,
):boolean{
  return !!message&&typeof message.id==='string'&&message.id.length>0&&
    message.id.length<=128&&!message.id.startsWith('local-')&&!message.deleted_at;
}
