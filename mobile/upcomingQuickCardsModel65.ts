import {localDayKey} from './activityMapCalendar46.ts';
import type {MyEventActivity,MyEventParticipation,MyEventRow} from './myEvents.ts';

const LIMIT65=3;

/** The only source is authenticated current joined membership rows.
 * ActivityMap Saved ★ and organizer-only entries are deliberately absent.
 */
export function upcomingQuickCards65<T extends MyEventParticipation>(
  rows:readonly MyEventRow<T>[],now:number,limit=LIMIT65,
):MyEventRow<T>[] {
  if(!Array.isArray(rows)||!Number.isFinite(now))return [];
  const count=Number.isSafeInteger(limit)?Math.min(LIMIT65,Math.max(0,limit)):0;
  if(count===0)return [];
  const seen=new Set<string>();
  return rows.filter(row=>{
    if(!row||row.left_at!==null||!row.activity||!row.activity_id||
      row.activity.id!==row.activity_id||seen.has(row.activity_id))return false;
    const activity=row.activity;
    const start=Date.parse(activity.start_at);
    const end=Date.parse(activity.end_at);
    if(activity.status!=='ACTIVE'||!Number.isFinite(start)||
      !Number.isFinite(end)||end<=start||end<=now)return false;
    seen.add(row.activity_id);
    return true;
  }).sort((a,b)=>{
    const sa=Date.parse(a.activity.start_at);
    const sb=Date.parse(b.activity.start_at);
    const ongoingA=sa<=now;
    const ongoingB=sb<=now;
    if(ongoingA!==ongoingB)return ongoingA?-1:1;
    const ta=ongoingA?Date.parse(a.activity.end_at):sa;
    const tb=ongoingB?Date.parse(b.activity.end_at):sb;
    return ta-tb||a.activity_id.localeCompare(b.activity_id);
  }).slice(0,count);
}

/** An internal Calendar day key, not an external calendar link.
 * The start day contains the event even when it continues overnight.
 */
export function upcomingCalendarDay65(
  activity:Pick<MyEventActivity,'start_at'|'end_at'>|null|undefined,
):string|null{
  if(!activity)return null;
  const start=Date.parse(activity.start_at);
  const end=Date.parse(activity.end_at);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return null;
  return localDayKey(new Date(start));
}
