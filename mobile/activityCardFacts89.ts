/** v89: honest, device-local event facts shared by map/list/organizer preview. */
export type ExploreFacts89={
  statusLabel:string;
  statusTone:'open'|'closed'|'neutral';
  durationLabel:string;
  capacityLabel:string;
  showAvailabilityNote:boolean;
};
export type CardFactsInput89={
  start_at:string;end_at:string;
  registration_open:boolean;
  capacity:number|null;
  status?:'ACTIVE'|'CANCELLED'|'COMPLETED';
};

export function activityCardFacts89(activity:CardFactsInput89,now:number):ExploreFacts89{
  const start=typeof activity?.start_at==='string'?Date.parse(activity.start_at):NaN;
  const end=typeof activity?.end_at==='string'?Date.parse(activity.end_at):NaN;
  const scheduleValid=Number.isFinite(now)&&Number.isFinite(start)&&
    Number.isFinite(end)&&end>start;
  const minutes=scheduleValid?Math.round((end-start)/60000):0;
  const durationLabel=!scheduleValid||minutes<1?'Duration unavailable':(
    (()=>{
      const days=Math.floor(minutes/1440);
      const hours=Math.floor((minutes%1440)/60);
      const rem=minutes%60;
      return [days?`${days}d`:null,hours?`${hours}h`:null,
        rem?`${rem}m`:null].filter(Boolean).join(' ');
    })()
  );
  const cap=activity?.capacity;
  const capacityLabel=cap===null?'No capacity limit':
    typeof cap==='number'&&Number.isSafeInteger(cap)&&cap>0?
      `Capacity ${cap}`:'Capacity unavailable';
  let statusLabel='Registration unavailable';
  let statusTone:ExploreFacts89['statusTone']='neutral';
  if(activity?.status==='CANCELLED'){
    statusLabel='Cancelled';statusTone='closed';
  }else if(activity?.status==='COMPLETED'){
    statusLabel='Completed';statusTone='closed';
  }else if(!scheduleValid){
    statusLabel='Schedule unavailable';
  }else if(now>=end){
    statusLabel='Event ended';statusTone='closed';
  }else if(activity?.status==='ACTIVE'&&now>=start){
    statusLabel='Registration closed';statusTone='closed';
  }else if(activity?.status==='ACTIVE'&&activity.registration_open===true){
    statusLabel='Registration open';statusTone='open';
  }else if(activity?.status==='ACTIVE'&&activity.registration_open===false){
    statusLabel='Registration closed';statusTone='closed';
  }
  return {statusLabel,statusTone,durationLabel,capacityLabel,
    showAvailabilityNote:statusTone==='open'};
}
