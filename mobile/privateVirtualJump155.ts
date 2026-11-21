/**
 * v155: exact already-loaded DM target selection for virtualized FlatList.
 * Never fetch a missing message, use optimistic rows or trust a stale index.
 */
export type DirectVirtualRow155={
  id:string;
  deleted_at?:string|null;
};
export function directVisibleIndex155(
  rows:readonly DirectVirtualRow155[], id:unknown,
):number{
  if(!Array.isArray(rows)||rows.length>200||typeof id!=='string'||
     !id||id.length>128||id.startsWith('local-'))return -1;
  return rows.findIndex(row=>!!row&&row.id===id&&!row.deleted_at);
}

export type DirectJump155={
  id:string;scope:string;viewPosition:number;retries:number;
};
/** A failed virtual jump retries only a still-authorized, loaded target. */
export function directJumpRetry155(
  pending:DirectJump155|null,scope:string,
  rows:readonly DirectVirtualRow155[],
  maxRetries=2,
):{index:number;next:DirectJump155}|null{
  if(!pending||pending.scope!==scope||pending.retries>=maxRetries||
     !Number.isInteger(pending.retries)||pending.retries<0||
     !Number.isFinite(pending.viewPosition)||pending.viewPosition<0||
     pending.viewPosition>1)return null;
  const index=directVisibleIndex155(rows,pending.id);
  if(index<0)return null;
  return {index,next:{...pending,retries:pending.retries+1}};
}
