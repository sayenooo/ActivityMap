/** v264: only let a group composer quote navigate to an original that
 * still exists in the authenticated, server-confirmed CURRENT group history.
 * This helper is presentation-only and never changes the reply or draft.
 */
import {groupReplyState200} from './groupReplyState200.ts';
import type {GroupReply200} from './groupReplyState200.ts';

export function groupComposerOriginal264<T extends GroupReply200>(
  selected:GroupReply200|null|undefined,
  confirmed:readonly T[]|null|undefined,
  visible:readonly {id?:unknown;deleted_at?:unknown}[]|null|undefined,
  foreground:boolean,
):string|null{
  if(foreground!==true)return null;
  const current=groupReplyState200(selected,confirmed);
  if(current.status!=='ready'||!current.target)return null;
  const id=current.target.id;
  if(typeof id!=='string'||!Array.isArray(visible)||
    !visible.some(row=>row?.id===id&&!row.deleted_at))return null;
  return id;
}
