/** v266: accept an unmeasured FlatList fallback ONLY for the still-active
 * requested row. Native failures from cancelled Reply/Search jumps must not
 * scroll the group chat away from the composer or a user's manual drag.
 */
export function groupFailedScrollOffset266(
  failedIndex:unknown,
  averageItemLength:unknown,
  expectedIndex:unknown,
  rowCount:unknown,
):number|null{
  if(!Number.isSafeInteger(failedIndex)||!Number.isSafeInteger(expectedIndex)||
    !Number.isSafeInteger(rowCount)||typeof failedIndex!=='number'||
    typeof expectedIndex!=='number'||typeof rowCount!=='number'||
    expectedIndex<0||expectedIndex>=rowCount||
    failedIndex!==expectedIndex||
    typeof averageItemLength!=='number'||
    !Number.isFinite(averageItemLength)||averageItemLength<0)return null;
  const offset=averageItemLength*expectedIndex;
  return Number.isFinite(offset)?Math.max(0,offset):null;
}
