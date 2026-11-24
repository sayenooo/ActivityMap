/** v293: show inbox refresh chrome only for a deliberate user request.
 * Background 12s/30s polling is never evidence of a manual refresh.
 * Both authenticated inbox requests must be observed starting and finishing
 * before hiding a manual indicator (unless the session becomes ineligible).
 */
export type ManualInboxRefresh293={
  accountId:string;
  sessionEpoch:number;
  groupSeen:boolean;
  directSeen:boolean;
};

export function advanceManualInboxRefresh293(
  current:ManualInboxRefresh293|null,
  accountId:string|null,
  sessionEpoch:number,
  eligible:boolean,
  groupLoading:boolean,
  directLoading:boolean,
):ManualInboxRefresh293|null{
  if(!current)return null;
  if(!eligible||current.accountId!==accountId||
    current.sessionEpoch!==sessionEpoch)return null;
  const groupSeen=current.groupSeen||groupLoading;
  const directSeen=current.directSeen||directLoading;
  if(groupSeen&&directSeen&&!groupLoading&&!directLoading)return null;
  if(groupSeen===current.groupSeen&&directSeen===current.directSeen)return current;
  return {...current,groupSeen,directSeen};
}
