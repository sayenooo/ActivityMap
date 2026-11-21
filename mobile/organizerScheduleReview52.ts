/** Organizer Schedule Review v52.0 — conflicts among this account's confirmed events. */
export type ScheduleActivity52 = {
  id:string;
  title:string;
  status:string;
  start_at:string;
  end_at:string;
};
export type JoinedSchedule52 = {
  activity_id:string;
  left_at:string|null;
  activity?:ScheduleActivity52|null;
};
export type ScheduleConflict52 = {
  id:string;
  title:string;
  start_at:string;
  end_at:string;
  source:'joined'|'organizing';
};

/**
 * Read-only, client-side guidance. The organizer may intentionally publish
 * simultaneous events; the backend alone decides if the payload is valid.
 * Candidate and existing ranges are UTC instants, half-open [start,end).
 */
export function findOrganizerScheduleConflicts52(
  proposedStart:string,proposedEnd:string,
  joined:readonly JoinedSchedule52[],
  organized:readonly ScheduleActivity52[],
  editingId:string|null=null,
):ScheduleConflict52[]{
  const from=Date.parse(proposedStart),to=Date.parse(proposedEnd);
  if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from)return [];
  const conflicts:ScheduleConflict52[]=[];
  const seen=new Set<string>();
  const consider=(row:ScheduleActivity52|undefined|null,source:ScheduleConflict52['source'])=>{
    if(!row||typeof row.id!=='string'||!row.id||seen.has(row.id))return;
    if(row.id===editingId)return;
    // Prefer the organizer's authoritative row even if a joined copy is stale.
    seen.add(row.id);
    // The calendar only regards active, confirmed schedules as commitments.
    if(row.status!=='ACTIVE')return;
    const start=Date.parse(row.start_at),end=Date.parse(row.end_at);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return;
    if(start>=to||end<=from)return;
    conflicts.push({id:row.id,title:typeof row.title==='string'?row.title:'',
      start_at:row.start_at,end_at:row.end_at,source});
  };
  // Owned event wins if the same activity also appears in joined memberships.
  for(const row of organized)consider(row,'organizing');
  for(const membership of joined){
    if(!membership||membership.left_at!==null||!membership.activity)continue;
    if(membership.activity_id!==membership.activity.id)continue;
    consider(membership.activity,'joined');
  }
  return conflicts.sort((a,b)=>
    Date.parse(a.start_at)-Date.parse(b.start_at)||a.id.localeCompare(b.id));
}

/** Format a validated interval as a concise confirmation-screen duration. */
export function organizerDuration52(startAt:string,endAt:string):string|null{
  const from=Date.parse(startAt),to=Date.parse(endAt);
  if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from)return null;
  const minutes=Math.round((to-from)/60000);
  const hours=Math.floor(minutes/60),remainder=minutes%60;
  if(hours===0)return `${minutes} min`;
  return remainder===0?`${hours}h`:`${hours}h ${remainder}m`;
}
