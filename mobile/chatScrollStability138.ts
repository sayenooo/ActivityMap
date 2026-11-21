/**
 * v138: A FlatList can report the same content dimensions multiple times while
 * recycling rows or resizing the iOS keyboard. Do not replay an auto-scroll
 * animation for every native callback. One physical point of height change is
 * enough to warrant a (nonanimated) bottom reanchor.
 *
 * This is presentation-only. Caller still checks message search and the user's
 * current near-bottom state before choosing to scroll.
 */
export function contentHeightChanged138(previous:unknown,next:unknown):boolean {
  if(typeof next!=='number'||!Number.isFinite(next)||next<=0)return false;
  if(previous===null)return true;
  if(typeof previous!=='number'||!Number.isFinite(previous)||previous<=0)return false;
  return Math.abs(next-previous)>=1;
}
