/** Pure v306 guards. Never authorize or invent a server revision. */
export type AttendanceState306='JOINED'|'CHECKED_IN';
export function validRevision306(value:unknown):value is number{
 return typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
}
export function correctionReason306(value:string):string|null{
 const reason=value.trim();
 return reason.length>0&&reason.length<=500&&!/[\p{C}]/u.test(reason)?reason:null;
}
export function stationLabel306(lastSeen:unknown,now:number):string{
 if(typeof lastSeen!=='string'||!Number.isFinite(now))return 'Status unknown';
 const seen=Date.parse(lastSeen);
 if(!Number.isFinite(seen)||seen>now)return 'Status unknown';
 return now-seen<=30000?'Recently seen':'Last seen over 30s ago';
}
export function cardStatus306(raw:unknown):{linked:boolean;link_id:string|null;linked_at:string|null}|null{
 if(!raw||typeof raw!=='object')return null;
 const r=raw as Record<string,unknown>;
 if(r.linked===false&&r.link_id===null&&r.linked_at===null)
  return {linked:false,link_id:null,linked_at:null};
 if(r.linked===true&&typeof r.link_id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.link_id)&&
  typeof r.linked_at==='string'&&Number.isFinite(Date.parse(r.linked_at)))
  return {linked:true,link_id:r.link_id,linked_at:r.linked_at};
 return null;
}
