/**
 * v229: The previous ACTIVE chat status must never grant writes after
 * foreground/background transitions or reopening the same event.
 * The history clock increments on any scope change or access revocation.
 * A verified revision is recorded only after authenticated access AND
 * history responses both pass validation. No credentials are stored here.
 */
export function isVerifiedChatEpoch229(
  verifiedRevision:number|null,
  currentHistoryRevision:number,
):boolean{
  return typeof verifiedRevision==='number' &&
    Number.isSafeInteger(verifiedRevision) && verifiedRevision>=0 &&
    Number.isSafeInteger(currentHistoryRevision) && currentHistoryRevision>=0 &&
    verifiedRevision===currentHistoryRevision;
}
