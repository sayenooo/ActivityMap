/**
 * v231: Forward's visible conversation may be the standalone My Events group,
 * not the selected Explore event. The standalone group takes precedence so
 * cached Explore access can never authorize a different displayed group.
 * This is a UI routing helper, not server authorization.
 */
export type VisibleGroupForward231={kind:'joined'|'explore';id:string};
export function visibleGroupForward231(
  joinedId:string|null,exploreId:string|null,exploreOpen:boolean,
):VisibleGroupForward231|null{
  if(typeof joinedId==='string'&&joinedId.trim().length>0)
    return {kind:'joined',id:joinedId};
  if(exploreOpen===true&&typeof exploreId==='string'&&exploreId.trim().length>0)
    return {kind:'explore',id:exploreId};
  return null;
}
/** Revalidate the visible Joined group with the authenticated server before
 * sending a forwarded message; a cached inbox row never grants write access.
 */
export function needsJoinedForwardPreflight231(
  targetId:string,visible:VisibleGroupForward231|null,
):boolean{
  return typeof targetId==='string'&&targetId.length>0&&
    visible?.kind==='joined'&&visible.id===targetId;
}
