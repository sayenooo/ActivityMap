import {validDirectMessage} from './directMessages.ts';
import {parseActivityInvitation72} from './activityInvitation72.ts';

/**
 * v77: Find the most recent valid incoming invitation in the last 100 DM
 * messages that was unread WHEN fetched from the authenticated thread.
 * The DM view marks messages as read on opening, so the caller keeps this
 * one-time ID in component memory to offer a user-triggered jump afterwards.
 * It neither infers server unread counts nor grants event access.
 */
export function findLatestUnreadInvitation77(rows:unknown,userId:unknown):string|null{
  if(!Array.isArray(rows)||rows.length>100||typeof userId!=='string'||!userId.trim())
    return null;
  let best:{id:string;time:number}|null=null;
  const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  for(const row of rows){
    if(!validDirectMessage(row)||!uuid.test(row.id)||
      row.sender_id===userId||!row.sender_id||row.read_at!=null||
      row.deleted_at!=null||!parseActivityInvitation72(row.content))continue;
    const time=Date.parse(row.sent_at);
    if(!Number.isFinite(time))continue;
    if(!best||time>best.time||(time===best.time&&row.id>best.id))
      best={id:row.id,time};
  }
  return best?.id??null;
}
