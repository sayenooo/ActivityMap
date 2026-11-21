/**
 * v142 — stable clock dependency for invitation list presentation.
 *
 * Shared invitation times are minute-precision wall-clock hints, so the
 * upcoming and day-group choices cannot change within one local minute.
 * Bucket the current clock to avoid re-sorting the whole loaded private
 * message history on every keystroke, tap or scroll-state update.
 * Never substitute this key for the real clock used by the UI labels.
 */
export function invitationMinuteKey142(now:unknown):number|null {
  if(typeof now!=='number'||!Number.isFinite(now)||
    !Number.isSafeInteger(now)||now<0)return null;
  return Math.floor(now/60_000);
}
