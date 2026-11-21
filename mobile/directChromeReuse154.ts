import type {DirectMessage} from './directMessages';

/**
 * v154: Only the fields read by v132's date/time and invitation presentation,
 * and v143's reply index, may determine whether their derived chrome is stale.
 *
 * Store immutable scalar snapshots, not message object references: when a
 * new history array contains an unexpectedly mutated old row, comparing with
 * the prior committed snapshot detects it. Read receipts and emoji reactions
 * deliberately do not appear here.
 */
export type DirectChromeKey154={
  id:string;
  sender_id:string;
  sent_at:string;
  content:string;
  reply_to_id:string|null|undefined;
  deleted_at:string|null|undefined;
};

export function directChromeKeys154(
  messages:readonly DirectMessage[],
):DirectChromeKey154[]|null{
  if(!Array.isArray(messages)||messages.length>200)return null;
  const keys:DirectChromeKey154[]=[];
  for(const message of messages){
    if(!message||typeof message.id!=='string'||
       typeof message.sender_id!=='string'||
       typeof message.sent_at!=='string'||
       typeof message.content!=='string')return null;
    keys.push({
      id:message.id,sender_id:message.sender_id,
      sent_at:message.sent_at,content:message.content,
      reply_to_id:message.reply_to_id,deleted_at:message.deleted_at,
    });
  }
  return keys;
}

/** Exact value comparisons avoid JSON/string-delimiter collisions. */
export function sameDirectChromeKeys154(
  previous:readonly DirectChromeKey154[]|null,
  incoming:readonly DirectChromeKey154[]|null,
):boolean{
  if(!previous||!incoming||previous.length!==incoming.length)return false;
  return previous.every((before,index)=>{
    const next=incoming[index];
    return !!before&&!!next&&
      before.id===next.id&&
      before.sender_id===next.sender_id&&
      before.sent_at===next.sent_at&&
      before.content===next.content&&
      before.reply_to_id===next.reply_to_id&&
      before.deleted_at===next.deleted_at;
  });
}
