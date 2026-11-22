import type {ChatBubblePosition134} from './chatBubbleGrouping134';

/** v198: keep group conversations scannable without hiding meaningful status.
 * The existing v134 grouping only joins verified, regular consecutive text.
 * This extra guard is deliberately conservative if callers supply stale chrome.
 * Each message remains an independent target and has its own accessible time.
 */
export function showGroupBubbleFooter198(
  position:ChatBubblePosition134|undefined,
  message:{
    delivery?:'sending'|'sent'|'failed';
    edited_at?:string|null;
    deleted_at?:string|null;
    reply_to_id?:string|null;
    media?:unknown;
    reactions?:readonly unknown[]|null;
  },
):boolean{
  if(!position?.joinedAfter)return true;
  if(!message||typeof message!=='object')return true;
  return message.delivery!==undefined||
    !!message.edited_at||!!message.deleted_at||
    !!message.reply_to_id||!!message.media||
    !!message.reactions?.length;
}
