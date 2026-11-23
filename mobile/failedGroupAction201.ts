/**
 * ActivityMap v201 — a failed send must never silently overwrite new typing.
 * When the draft is empty, the user can restore the failed message for review.
 * When the draft has newer text, offer Copy instead; do not erase either.
 *
 * A failed/ambiguous send is never automatically retried.
 */
export type FailedGroupAction201='restore'|'copy';

export function failedGroupAction201(draft:unknown,replyAvailable=true):FailedGroupAction201{
  // A vanished/deleted Reply target must never be silently converted into
  // an ordinary message while restoring a failed/ambiguous send.
  return replyAvailable!==true ||
    (typeof draft==='string'&&draft.trim().length>0)?'copy':'restore';
}

export function failedGroupActionLabel201(draft:unknown,replyAvailable=true):string{
  return failedGroupAction201(draft,replyAvailable)==='copy'
    ?'Copy unsent message':'Restore unsent message';
}
