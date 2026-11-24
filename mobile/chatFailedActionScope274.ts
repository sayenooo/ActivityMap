/** v274: A stale failed-send row callback must not copy content from a
 * previous conversation or dismiss another conversation's outbox.
 * These guards are pure and consume only committed, scope-owned data.
 */
export type FailedActionRow274={
  id:unknown; content:unknown; delivery?:unknown;
};
export type FailedActionTicket274={
  scope:string; id:string; content:string;
};
export function canActOnFailedRow274(
  ticket:FailedActionTicket274|null|undefined,
  activeScope:unknown,committedScope:unknown,
  rows:readonly FailedActionRow274[]|null|undefined,
):boolean{
  if(!ticket||typeof ticket.scope!=='string'||ticket.scope.length===0||
     typeof ticket.id!=='string'||!ticket.id.startsWith('local-')||
     typeof ticket.content!=='string'||ticket.content.length===0||
     activeScope!==ticket.scope||committedScope!==ticket.scope||
     !Array.isArray(rows))return false;
  return rows.some(row=>row?.id===ticket.id&&
    row.content===ticket.content&&row.delivery==='failed');
}
export function canActOnFailedNotice274(
  ticketScope:unknown,activeScope:unknown,committedScope:unknown,
  ticketText:unknown,committedText:unknown,
):boolean{
  return typeof ticketScope==='string'&&ticketScope.length>0&&
    activeScope===ticketScope&&committedScope===ticketScope&&
    typeof ticketText==='string'&&ticketText.length>0&&
    committedText===ticketText;
}
