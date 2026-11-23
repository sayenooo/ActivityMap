/**
 * ActivityMap v201 — a failed send must never silently overwrite new typing.
 * When the draft is empty, the user can restore the failed message for review.
 * When the draft has newer text, offer Copy instead; do not erase either.
 *
 * A failed/ambiguous send is never automatically retried.
 */
export type FailedGroupAction201='restore'|'copy';

export function failedGroupAction201(draft:unknown,replyAvailable?:unknown):FailedGroupAction201{
  // Single-argument legacy calls are for ordinary failed messages.
  // When a Reply availability flag IS supplied it must be explicitly true:
  // null/undefined/malformed flags cannot authorize losing a Reply target.
  const sourceReady=arguments.length<2||replyAvailable===true;
  return !sourceReady ||
    (typeof draft==='string'&&draft.trim().length>0)?'copy':'restore';
}

export function failedGroupActionLabel201(draft:unknown,replyAvailable?:unknown):string{
  const action=arguments.length<2
    ?failedGroupAction201(draft):failedGroupAction201(draft,replyAvailable);
  return action==='copy'?'Copy unsent message':'Restore unsent message';
}
