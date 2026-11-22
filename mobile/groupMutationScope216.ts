/**
 * v216: Group Edit and Delete share a ref-owned mutation lock.
 * An old A operation cannot release B's lock or a freshly revisited A lock.
 * A rendered edit text/message belongs only to its original chat epoch.
 */
export type GroupMutationLock216={
  revision:number;
  action:'edit'|'delete'|null;
  messageId:string|null;
};
export type GroupEditState216<T>={revision:number;value:T};

export function groupMutationLocked216(
  lock:GroupMutationLock216,revision:number,
):boolean{
  return lock.revision===revision&&lock.action!==null;
}
export function releaseGroupMutation216(
  lock:GroupMutationLock216,
  revision:number,action:'edit'|'delete',messageId:string,
):GroupMutationLock216{
  return lock.revision===revision&&lock.action===action&&lock.messageId===messageId
    ? {revision,action:null,messageId:null}:lock;
}
export function visibleGroupEdit216<T>(
  state:GroupEditState216<T>,revision:number,fallback:T,
):T{
  return state.revision===revision?state.value:fallback;
}
