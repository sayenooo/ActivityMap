import {isVerifiedChatEpoch229} from './groupChatAuthEpoch229';

/** v277: Only show server-provided group history in the same currently
 * verified auth/history epoch. A new account, event, JWT, foreground epoch,
 * or chat reopening must not display rows from an old verified session.
 * This is presentation only: no message deletion or network side effects.
 */
const HIDDEN_GROUP_MESSAGES277:readonly never[]=[];
export function verifiedGroupMessages277<T>(
  rows:readonly T[]|null|undefined,
  verifiedRevision:number|null,
  currentRevision:number,
  visible:boolean,
):readonly T[]{
  if(visible!==true||!isVerifiedChatEpoch229(verifiedRevision,currentRevision)||
     !Array.isArray(rows))return HIDDEN_GROUP_MESSAGES277;
  return rows;
}
