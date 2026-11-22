/**
 * v219: Bio/avatar and friendship UI belong to one verified member epoch.
 * Scoped view masks stale data before a React navigation effect runs.
 */
export type ScopedMemberProfile219<T>={revision:number;value:T};
export type ProfileActionLock219={revision:number;memberId:string|null};
export function visibleMemberProfile219<T>(
  state:ScopedMemberProfile219<T>,revision:number,fallback:T,
):T{
  return Number.isSafeInteger(revision)&&revision>=0&&
    state.revision===revision?state.value:fallback;
}
export function profileActionLocked219(
  lock:ProfileActionLock219,revision:number,
):boolean{
  return Number.isSafeInteger(revision)&&revision>=0&&
    lock.revision===revision&&lock.memberId!==null;
}
export function releaseProfileAction219(
  lock:ProfileActionLock219,revision:number,memberId:string,
):ProfileActionLock219{
  return lock.revision===revision&&lock.memberId===memberId
    ? {revision,memberId:null}:lock;
}
