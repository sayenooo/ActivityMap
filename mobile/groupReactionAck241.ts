/**
 * v241: the group reaction RPC returns the message that was toggled plus
 * its resulting emoji (the requested emoji, or null when deliberately removed).
 * An HTTP 200 or arbitrary JSON object alone is not a confirmed write.
 * This validator never infers membership, status, or reaction counts.
 */
const REACTIONS241=['❤️','😂','👍','🔥','😮','😢'] as const;
/** v245: unlike a deliberate toggle, a quick heart must positively add ❤️. */
export function verifiedQuickHeartAck245(value:unknown,messageId:unknown):boolean{
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&
    typeof messageId==='string'&&messageId.length>0&&messageId.length<=128&&
    !messageId.startsWith('local-')&&
    (value as Record<string,unknown>).message_id===messageId&&
    (value as Record<string,unknown>).emoji==='❤️';
}

export function verifiedGroupReactionAck241(
  response:unknown,messageId:unknown,requestedEmoji:unknown,
):boolean{
  if(typeof messageId!=='string'||messageId.length===0||messageId.length>128||
     messageId.startsWith('local-')||typeof requestedEmoji!=='string'||
     !REACTIONS241.some(emoji=>emoji===requestedEmoji)||
     !response||typeof response!=='object'||Array.isArray(response))return false;
  const record=response as Record<string,unknown>;
  return record.message_id===messageId&&
    (record.emoji===requestedEmoji||record.emoji===null);
}
