/** v275: Local optimistic private bubbles/failed notices belong to exactly
 * one authenticated user+peer+token session. Mask them synchronously in render
 * on scope changes, before effect-driven cleanup can run. This helper is pure:
 * no token, content, or message is ever persisted or sent.
 */
const EMPTY_DIRECT_PENDING275: readonly never[]=[];
export function scopedPrivatePending275<T>(
  rows:readonly T[]|null|undefined,
  owningScope:unknown,currentScope:unknown,
):readonly T[]{
  if(typeof owningScope!=='string'||!owningScope||
     owningScope!==currentScope||!Array.isArray(rows))
    return EMPTY_DIRECT_PENDING275;
  return rows;
}
export function scopedPrivateNotice275(
  notice:unknown,owningScope:unknown,currentScope:unknown,
):string|null{
  return typeof owningScope==='string'&&!!owningScope&&
    owningScope===currentScope&&typeof notice==='string'&&notice.length>0
      ?notice:null;
}
