/**
 * v218: an in-flight group reaction and a selected message menu belong to a
 * single render session. Old A cannot unlock B or reappear after A -> B -> A.
 */
export type GroupReactionLock218={revision:number;messageId:string|null};
export type GroupMenuState218<T>={revision:number;value:T|null};

export function groupReactionLocked218(
  lock:GroupReactionLock218,revision:number,
):boolean{
  return Number.isSafeInteger(revision)&&revision>=0&&
    lock.revision===revision&&lock.messageId!==null;
}
export function releaseGroupReaction218(
  lock:GroupReactionLock218,revision:number,messageId:string,
):GroupReactionLock218{
  return lock.revision===revision&&lock.messageId===messageId
    ? {revision,messageId:null}:lock;
}
export function visibleReactionBusy218(
  busy:GroupReactionLock218|null,revision:number,
):string|null{
  return busy&&groupReactionLocked218(busy,revision)?busy.messageId:null;
}
export function visibleGroupMenu218<T>(
  menu:GroupMenuState218<T>,revision:number,
):T|null{
  return Number.isSafeInteger(revision)&&revision>=0&&
    menu.revision===revision?menu.value:null;
}
