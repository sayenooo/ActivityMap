/**
 * v156: exact already-loaded DM target selection for virtualized FlatList.
 * Never fetch a missing message, use optimistic rows or trust a stale index.
 */
export type DirectVirtualRow156={
  id:string;
  deleted_at?:string|null;
};
export function directVisibleIndex156(
  rows:readonly DirectVirtualRow156[], id:unknown,
):number{
  if(!Array.isArray(rows)||rows.length>200||typeof id!=='string'||
     !id||id.length>128||id.startsWith('local-'))return -1;
  return rows.findIndex(row=>!!row&&row.id===id&&!row.deleted_at);
}

export type DirectJump156={
  id:string;scope:string;viewPosition:number;retries:number;
};
/** A failed virtual jump retries only a still-authorized, loaded target. */
export function directJumpRetry156(
  pending:DirectJump156|null,scope:string,
  rows:readonly DirectVirtualRow156[],
  maxRetries=2,
):{index:number;next:DirectJump156}|null{
  if(!pending||pending.scope!==scope||pending.retries>=maxRetries||
     !Number.isInteger(pending.retries)||pending.retries<0||
     !Number.isFinite(pending.viewPosition)||pending.viewPosition<0||
     pending.viewPosition>1)return null;
  const index=directVisibleIndex156(rows,pending.id);
  if(index<0)return null;
  return {index,next:{...pending,retries:pending.retries+1}};
}
