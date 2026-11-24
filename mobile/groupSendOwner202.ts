/** v202: a group request belongs only to the render-session that started it.
 * If the same user goes A -> B -> A, neither A's earlier response nor its
 * optimistic bubble can reappear. Never store an auth token in a message row.
 */
export type GroupSendOwner202={scope:string;revision:number};
export type ScopedGroupPending202={ownerRevision202?:number};

export function nextGroupSendOwner202(
  previous:GroupSendOwner202,
  currentScope:string,
):GroupSendOwner202{
  if(previous.scope===currentScope)return previous;
  return {scope:currentScope,revision:previous.revision+1};
}

export function currentGroupSend202(
  startedRevision:number,
  owner:GroupSendOwner202,
):boolean{
  return Number.isSafeInteger(startedRevision)&&startedRevision>=0&&
    owner.revision===startedRevision;
}

export function activeGroupPending202<T extends ScopedGroupPending202>(
  pending:readonly T[],
  owner:GroupSendOwner202,
):T[]{
  return pending.filter(item=>item.ownerRevision202===owner.revision);
}
