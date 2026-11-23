/** v244: only the original editor intent can clear its saved group draft.
 * Comparing text alone is not enough: A and B can have identical content.
 * A-B-A group/account switching remains protected by groupSendOwner202.
 */
export function groupDraftIntentCurrent244(
  submittedEpoch:unknown,currentEpoch:unknown,
):boolean{
  return typeof submittedEpoch==='number'&&Number.isSafeInteger(submittedEpoch)&&
    submittedEpoch>=0&&typeof currentEpoch==='number'&&
    Number.isSafeInteger(currentEpoch)&&currentEpoch>=0&&
    submittedEpoch===currentEpoch;
}
