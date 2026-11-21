/**
 * ActivityMap v145 — bounded recovery for an unmeasured FlatList search result.
 *
 * The group chat has already loaded and authorized these messages. A failed
 * native scrollToIndex may be retried at most twice, only while the exact same
 * search result and authenticated group scope remain active. No network, time,
 * async side effects or untrusted guessed destinations are involved.
 */
export type SearchJumpRow145={id:string;deleted_at?:string|null};
export type PendingGroupSearch145={id:string;scope:string;retries:number};
export type SearchRetry145={pending:PendingGroupSearch145;index:number};

export function nextGroupSearchRetry145(
  pending:PendingGroupSearch145|null,
  scope:unknown,
  activeMatchId:unknown,
  searchOpen:unknown,
  rows:readonly SearchJumpRow145[],
):SearchRetry145|null{
  if(!pending||searchOpen!==true||
     typeof scope!=='string'||!scope||pending.scope!==scope||
     typeof pending.id!=='string'||!pending.id||pending.id.length>128||
     pending.id.startsWith('local-')||
     activeMatchId!==pending.id||
     !Number.isSafeInteger(pending.retries)||pending.retries<0||
     pending.retries>=2||
     !Array.isArray(rows)||rows.length>500)return null;
  const index=rows.findIndex(row=>row?.id===pending.id&&!row.deleted_at);
  if(index<0)return null;
  return {pending:{id:pending.id,scope:pending.scope,retries:pending.retries+1},index};
}
