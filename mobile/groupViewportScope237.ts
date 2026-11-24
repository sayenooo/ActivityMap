/** v237: render-time visibility of group scroll UI is bound to a
 * monotonically advancing conversation revision, never a previous group.
 * A bad or absent revision fails closed rather than exposing an old badge. */
export function scopedGroupViewport237<T>(
  record:{revision:number;value:T}|null|undefined,
  currentRevision:number,
  fallback:T,
):T{
  return record && Number.isSafeInteger(currentRevision) &&
    currentRevision>=0 && record.revision===currentRevision
    ? record.value : fallback;
}
