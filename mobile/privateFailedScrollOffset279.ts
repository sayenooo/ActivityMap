/** v279: Fail closed on React Native FlatList index failures in Direct.
 * Native failures may arrive after a manual scroll, a new Reply/Search jump,
 * or an auth-session change. Never use their unverified measurements to
 * reposition the user's private-message viewport.
 */
export function privateFailedScrollOffset279(
  failedIndex:unknown,
  averageItemLength:unknown,
  expectedIndex:unknown,
  rowCount:unknown,
):number|null{
  if(typeof failedIndex!=='number'||!Number.isSafeInteger(failedIndex)||
     typeof expectedIndex!=='number'||!Number.isSafeInteger(expectedIndex)||
     typeof rowCount!=='number'||!Number.isSafeInteger(rowCount)||
     rowCount<1||rowCount>200||
     expectedIndex<0||expectedIndex>=rowCount||
     failedIndex!==expectedIndex||
     typeof averageItemLength!=='number'||
     !Number.isFinite(averageItemLength)||averageItemLength<0||
     (expectedIndex>0&&averageItemLength===0))return null;
  const offset=averageItemLength*expectedIndex;
  // Do not permit an overflowing/unbounded native measurement to yank
  // the viewport arbitrarily far away from the chat composer.
  return Number.isFinite(offset)&&offset>=0&&offset<=2_000_000?offset:null;
}
