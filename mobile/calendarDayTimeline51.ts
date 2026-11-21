import {eventsOnCalendarDay,localDayFromKey} from './activityMapCalendar46.ts';
import type {CalendarEntry} from './activityMapCalendar46.ts';

export type TimelineEventActivity51 = {
  id:string; start_at:string; end_at:string; status:string;
};
export type DayTimelineEvent51<T extends TimelineEventActivity51> = {
  type:'event';
  entry:CalendarEntry<T>;
  startMs:number;
  endMs:number;
  timeLabel:string;
  continuesFromPrevious:boolean;
  continuesIntoNext:boolean;
};
export type DayTimelineGap51 = {
  type:'gap';
  startMs:number;
  endMs:number;
  minutes:number;
  timeLabel:string;
};
export type DayTimelineRow51<T extends TimelineEventActivity51> =
  DayTimelineEvent51<T> | DayTimelineGap51;

export type DayTimeline51<T extends TimelineEventActivity51> = {
  rows:DayTimelineRow51<T>[];
  unbookedMinutes:number;
  planningWindowLabel:string;
  bookedCount:number;
  savedCount:number;
};

const PLANNING_START_HOUR=8;
const PLANNING_END_HOUR=22;
const two=(number:number)=>String(number).padStart(2,'0');

function localTime51(time:number,endOfDay?:number):string {
  if(time===endOfDay)return '24:00';
  const d=new Date(time);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
export function timelineDuration51(minutes:number):string {
  if(!Number.isFinite(minutes)||minutes<0)return '0 min';
  const h=Math.floor(minutes/60),m=Math.round(minutes%60);
  if(h===0)return `${m} min`;
  return m===0?`${h}h`:`${h}h ${m}m`;
}

/**
 * Day Timeline v51.0 — device-local ActivityMap itinerary, not system availability.
 * "Unbooked" compares only joined/organized events in the explicit 08–22
 * planning window; tentative Saved plans never block a free slot.
 * Intervals use [start,end): adjacent events do not overlap.
 */
export function buildDayTimeline51<T extends TimelineEventActivity51>(
  entries:readonly CalendarEntry<T>[],dayKey:string,
):DayTimeline51<T>{
  const empty:DayTimeline51<T>={
    rows:[],unbookedMinutes:0,planningWindowLabel:'08:00–22:00',
    bookedCount:0,savedCount:0,
  };
  const day=localDayFromKey(dayKey);
  if(!day)return empty;
  const nextDay=new Date(day);
  nextDay.setDate(nextDay.getDate()+1);
  const dayStartMs=day.getTime(),dayEndMs=nextDay.getTime();
  const plannedStart=new Date(day.getFullYear(),day.getMonth(),day.getDate(),
    PLANNING_START_HOUR).getTime();
  const plannedEnd=new Date(day.getFullYear(),day.getMonth(),day.getDate(),
    PLANNING_END_HOUR).getTime();

  const events:DayTimelineEvent51<T>[]=eventsOnCalendarDay(entries,dayKey)
    .flatMap(entry=>{
      if(entry.activity.status==='CANCELLED')return [];
      const starts=Date.parse(entry.activity.start_at);
      const ends=Date.parse(entry.activity.end_at);
      if(!Number.isFinite(starts)||!Number.isFinite(ends)||ends<=starts)return [];
      const startMs=Math.max(starts,dayStartMs);
      const endMs=Math.min(ends,dayEndMs);
      if(endMs<=startMs)return [];
      return [{
        type:'event' as const,entry,startMs,endMs,
        timeLabel:`${localTime51(startMs)}–${localTime51(endMs,dayEndMs)}`,
        continuesFromPrevious:starts<dayStartMs,
        continuesIntoNext:ends>dayEndMs,
      }];
    })
    .sort((a,b)=>a.startMs-b.startMs||
      (a.entry.kind==='saved'?1:0)-(b.entry.kind==='saved'?1:0)||
      a.entry.activity.id.localeCompare(b.entry.activity.id));

  const busy=events.filter(item=>item.entry.kind!=='saved'&&
    item.entry.activity.status==='ACTIVE')
    .map(item=>({
      start:Math.max(item.startMs,plannedStart),
      end:Math.min(item.endMs,plannedEnd),
    }))
    .filter(range=>range.end>range.start)
    .sort((a,b)=>a.start-b.start||a.end-b.end);

  const gaps:DayTimelineGap51[]=[];
  let cursor=plannedStart;
  const addGap=(start:number,end:number)=>{
    if(end<=start)return;
    gaps.push({
      type:'gap',startMs:start,endMs:end,
      minutes:Math.round((end-start)/60_000),
      timeLabel:`${localTime51(start)}–${localTime51(end)}`,
    });
  };
  for(const item of busy){
    if(item.start>cursor)addGap(cursor,item.start);
    cursor=Math.max(cursor,item.end);
  }
  if(cursor<plannedEnd)addGap(cursor,plannedEnd);
  const rows:DayTimelineRow51<T>[]=[...events,...gaps].sort((a,b)=>
    a.startMs-b.startMs || (a.type==='event'?-1:1)-(b.type==='event'?-1:1));
  return {
    rows,unbookedMinutes:gaps.reduce((total,gap)=>total+gap.minutes,0),
    planningWindowLabel:empty.planningWindowLabel,
    bookedCount:events.filter(item=>item.entry.kind!=='saved'&&
      item.entry.activity.status==='ACTIVE').length,
    savedCount:events.filter(item=>item.entry.kind==='saved').length,
  };
}
