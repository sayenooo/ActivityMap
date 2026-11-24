/**
 * v224: only show an acknowledged forwarded message inside the very same
 * authorized group-chat view that was open when the user tapped Forward.
 * A forward to a different group is still sent to that group; it is simply
 * rendered there by the next verified poll rather than leaking into the
 * currently displayed conversation.
 */
export type GroupForwardSurface224={
  destinationId:string;
  visibleId:string|null;
  chatOpen:boolean;
  chatRevision:number;
  historyRevision:number;
};
export function mayApplyGroupForward224(
  started:GroupForwardSurface224,current:GroupForwardSurface224,
):boolean{
  return typeof started.destinationId==='string' &&
    started.destinationId.length>0 &&
    started.destinationId===current.destinationId &&
    started.visibleId===started.destinationId &&
    current.visibleId===started.destinationId &&
    started.chatOpen===true && current.chatOpen===true &&
    Number.isSafeInteger(started.chatRevision) && started.chatRevision>=0 &&
    Number.isSafeInteger(started.historyRevision) && started.historyRevision>=0 &&
    started.chatRevision===current.chatRevision &&
    started.historyRevision===current.historyRevision;
}
