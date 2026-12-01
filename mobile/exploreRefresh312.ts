/** Latest-started list request wins; older replies cannot replace it. */
export class ExploreReadEpoch312 {
 private revision=0;
 begin():number{return ++this.revision;}
 isCurrent(ticket:number):boolean{return ticket===this.revision;}
}

/** Wake at known start/end and rolling seven-day boundaries, otherwise at
 * most every 30 seconds. No network polling or native permissions. */
export function nextDiscoveryDelay312(events:readonly {start_at:string;end_at:string}[],now:number):number{
 if(!Number.isFinite(now))return 30000;
 let delay=30000;
 const midnight=new Date(now);midnight.setHours(24,0,0,0);
 const boundaries=[midnight.getTime()];
 for(const event of events){
  if(!event)continue;
  const start=Date.parse(event.start_at),end=Date.parse(event.end_at);
  boundaries.push(start,end,start-7*86400000+1);
 }
 for(const boundary of boundaries)if(Number.isFinite(boundary)&&boundary>now)
  delay=Math.min(delay,boundary-now);
 return Math.max(1,delay);
}
