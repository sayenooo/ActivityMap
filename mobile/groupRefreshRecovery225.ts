/**
 * v225: A temporary connection failure is not proof of lost group membership.
 * Keep only previously verified history visible but disable sending until
 * the next successful authenticated access + history refresh. A known 401,
 * 403, 404, or 410 is authoritative and must clear that private history.
 */
export type GroupAccess225 = {
  status:'ACTIVE'|'READ_ONLY';notice:string|null;
};
export const OFFLINE_CHAT_NOTICE225 =
  'Connection interrupted. Sending is paused until chat access is verified.';

export function groupRefreshDenied225(reason:unknown):boolean{
  if(reason instanceof Error && reason.message==='Please sign in again.')return true;
  if(!reason||typeof reason!=='object'||!('status' in reason))return false;
  const status=(reason as {status:unknown}).status;
  return status===401||status===403||status===404||status===410;
}

export function readOnlyAfterGroupRefreshFailure225<T extends GroupAccess225>(
  previous:T|null,
):T|null{
  if(!previous||previous.status==='READ_ONLY')return previous;
  return {...previous,status:'READ_ONLY',notice:OFFLINE_CHAT_NOTICE225} as T;
}
