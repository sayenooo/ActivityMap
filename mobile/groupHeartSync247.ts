import {quickHeartAcknowledged240,type QuickHeartReceipt240} from './groupQuickHeartReceipt240.ts';

/**
 * A positively acknowledged quick-heart write may outlive its follow-up GET.
 * Show truthful, non-numeric sync feedback until history confirms the reaction.
 * Never imply a count or permission from an optimistic local message.
 */
export type GroupHeartHistory247={
  id?:unknown;
  deleted_at?:unknown;
  reactions?:readonly {emoji?:unknown;mine?:unknown}[]|null;
};
export function showAcknowledgedHeartSync247(
  receipts:QuickHeartReceipt240,
  revision:number,
  message:GroupHeartHistory247|null|undefined,
  writableAndForeground:boolean,
):boolean{
  if(writableAndForeground!==true||!message||!!message.deleted_at||
     !quickHeartAcknowledged240(receipts,revision,message.id))return false;
  if(message.reactions!=null&&!Array.isArray(message.reactions))return false;
  // A server-confirmed selection on this user supersedes the receipt. This
  // includes an explicit replacement from a second phone to another emoji.
  return !message.reactions?.some(reaction=>reaction?.mine===true);
}
