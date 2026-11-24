/** v214: a group member directory or nickname map belongs to one
 * group/account/foreground generation. The consumer must mask stale React
 * state during render, before its effect can reset anything.
 */
export type MemberView214<T>={revision:number;value:T};

export function visibleMemberView214<T>(
  state:MemberView214<T>,
  currentRevision:number,
  empty:T,
):T{
  return state.revision===currentRevision?state.value:empty;
}
