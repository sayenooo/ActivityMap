import {quickHeartAllowed128} from './messageGestures128.ts';

/**
 * v206 — closed/read-only ActivityMap group chats can display historical
 * reactions but cannot create, remove or replace them.
 * React Native disabled controls are not a security boundary: the handler
 * independently enforces the same rule before dispatching the existing API.
 */
export function groupReactionEnabled206(
  status:unknown,
  foreground:unknown,
  authenticatedHandler:unknown,
  pending:unknown,
  message:{id?:unknown;deleted_at?:unknown}|null|undefined,
):boolean{
  return status==='ACTIVE'&&foreground===true&&
    authenticatedHandler===true&&pending===false&&
    quickHeartAllowed128(message);
}
