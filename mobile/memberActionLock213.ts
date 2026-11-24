/**
 * v213: group member management requests must own their busy lock.
 * A late result from group A must not unlock a different action in group B
 * or the newly revisited group A. Permission checks remain server-enforced.
 */
export type MemberActionLock213={revision:number;active:boolean};

export function memberActionLocked213(lock:MemberActionLock213,revision:number):boolean{
  return lock.active&&lock.revision===revision;
}
export function releaseMemberAction213(
  lock:MemberActionLock213,revision:number,
):MemberActionLock213{
  return lock.revision===revision?{revision,active:false}:lock;
}
