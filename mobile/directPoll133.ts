import {mergeDirectMessages,validDirectMessage} from './directMessages.ts';
import type {DirectMessage,DirectReaction} from './directMessages.ts';

/**
 * v133: a five-second inbox poll frequently returns the exact same 100 DMs.
 * Preserve the React state array identity when nothing visible has changed;
 * otherwise v132 metadata caches and every message bubble are needlessly rebuilt.
 *
 * Always merge with the existing authenticated, bounded message model first,
 * so edit/delete, read receipts, reply references, reactions and server ordering
 * retain their existing behavior. This helper only decides whether the merged
 * result has actually changed, not which network data is trusted.
 */
function sameReactions133(
  left:readonly DirectReaction[]|undefined,
  right:readonly DirectReaction[]|undefined,
):boolean{
  if(left===right)return true;
  if(!left||!right||left.length!==right.length)return false;
  return left.every((reaction,i)=>
    reaction.emoji===right[i].emoji&&
    reaction.count===right[i].count&&
    reaction.mine===right[i].mine);
}

/** Future backend fields must not be frozen just because v133 doesn't render them yet. */
function sameOwnFields133(a:DirectMessage,b:DirectMessage):boolean{
  const left=a as unknown as Record<string,unknown>;
  const right=b as unknown as Record<string,unknown>;
  const keys=Object.keys(left);
  return keys.length===Object.keys(right).length&&
    keys.every(key=>Object.prototype.hasOwnProperty.call(right,key)&&
      (key==='reactions'||Object.is(left[key],right[key])));
}

function sameDirectRow133(a:DirectMessage,b:DirectMessage):boolean{
  return a.id===b.id&&a.sender_id===b.sender_id&&
    a.content===b.content&&a.sent_at===b.sent_at&&
    a.read_at===b.read_at&&a.edited_at===b.edited_at&&
    a.deleted_at===b.deleted_at&&a.reply_to_id===b.reply_to_id&&
    sameReactions133(a.reactions,b.reactions)&&sameOwnFields133(a,b);
}

/** Use only for server history polling; local sending remains a separate outbox. */
export function reconcileDirectPoll133(
  previous:DirectMessage[],incoming:DirectMessage[],
):DirectMessage[]{
  const merged=mergeDirectMessages(previous,incoming);
  // v147: preserve the *entire* array when nothing changed (v133), including
  // its current ordering, so no downstream React work is scheduled.
  if(previous.length===merged.length&&
     previous.every((row,i)=>validDirectMessage(row)&&sameDirectRow133(row,merged[i])))return previous;

  // A new message, edit or read receipt must not replace 99 unrelated
  // verified bubble objects. Reuse each unchanged row by server-confirmed ID.
  // Work on the already-merged, ordered, bounded (max 100) authorized snapshot.
  const oldById=new Map<string,DirectMessage>();
  for(const row of previous){
    if(validDirectMessage(row))oldById.set(row.id,row);
  }
  return merged.map(row=>{
    const old=oldById.get(row.id);
    return old&&sameDirectRow133(old,row)?old:row;
  });
}
