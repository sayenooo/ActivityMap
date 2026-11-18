/**
 * v74: Public activity UUIDs only identify a discoverable event.
 * They are not invite tokens, deep links, credentials or join permissions.
 */
export const PUBLIC_EVENT_ID_PREFIX74='ActivityMap event ID: ';

export function isPublicActivityId74(value:unknown):value is string{
  return typeof value==='string'&&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
}

export type InvitedActivity74={id:string;status:string;end_at:string};

/** Accept only a unique, currently active event from a fresh public /activities list. */
export function findPublicInvitedActivity74<T extends InvitedActivity74>(
  publicRows:readonly T[],activityId:unknown,now=Date.now(),
):T|null{
  if(!Array.isArray(publicRows)||!isPublicActivityId74(activityId)||
    !Number.isFinite(now))return null;
  const matching=publicRows.filter(event=>
    event!=null&&typeof event.id==='string'&&
    event.id.toLowerCase()===activityId.toLowerCase()&&
    event.status==='ACTIVE'&&
    typeof event.end_at==='string'&&Number.isFinite(Date.parse(event.end_at))&&
    Date.parse(event.end_at)>now);
  return matching.length===1?matching[0]:null;
}
