import {calendarCreateDraft55} from './calendarCreate55.ts';
import {buildDayTimeline51} from './calendarDayTimeline51.ts';
import type {TimelineEventActivity51} from './calendarDayTimeline51.ts';
import type {CalendarEntry} from './activityMapCalendar46.ts';
import {localDayFromKey,localDayKey} from './activityMapCalendar46.ts';
import type {TimelineGapChoice57} from './timelineGapChoices57.ts';

export type CalendarDuration59=30|60|90|120|180|240;
export const CALENDAR_DURATIONS59:[
  {minutes:30;label:'30 min'},
  {minutes:60;label:'1 hour'},
  {minutes:90;label:'1.5 hours'},
  {minutes:120;label:'2 hours'},
  {minutes:180;label:'3 hours'},
  {minutes:240;label:'4 hours'},
]=[
  {minutes:30,label:'30 min'},
  {minutes:60,label:'1 hour'},
  {minutes:90,label:'1.5 hours'},
  {minutes:120,label:'2 hours'},
  {minutes:180,label:'3 hours'},
  {minutes:240,label:'4 hours'},
];

export function isCalendarDuration59(value:number):value is CalendarDuration59{
  return CALENDAR_DURATIONS59.some(option=>option.minutes===value);
}

const pad=(v:number)=>String(v).padStart(2,'0');
const timeLabel=(date:Date)=>pad(date.getHours())+':'+pad(date.getMinutes());

/**
 * v59: exact candidate starts for 30 / 60 / 90 / 120 / 180 / 240
 * minutes, entirely in one unbooked ActivityMap gap between 08–22.
 * The explicit v55 duration argument remains the source of truth for
 * the 10-minute buffer and backend's strict 14-day publishing horizon.
 * Saved ★ does not count as a confirmed commitment.
 */
export function calendarDurationChoices59<T extends TimelineEventActivity51>(
  entries:readonly CalendarEntry<T>[],dayKey:string,now:number,
  durationMinutes:number,
):TimelineGapChoice57[]{
  if(!isCalendarDuration59(durationMinutes)||!Number.isFinite(now))return [];
  const day=localDayFromKey(dayKey);
  if(!day)return [];
  const gaps=buildDayTimeline51(entries,dayKey).rows
    .filter(row=>row.type==='gap');
  const choices:TimelineGapChoice57[]=[];
  for(let minutes=480;minutes<=1320-durationMinutes;minutes+=30){
    const start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),
      Math.floor(minutes/60),minutes%60,0,0);
    const startMs=start.getTime(),endMs=startMs+durationMinutes*60_000;
    if(localDayKey(start)!==dayKey||
      start.getHours()!==Math.floor(minutes/60)||
      start.getMinutes()!==minutes%60)continue;
    if(!gaps.some(gap=>startMs>=gap.startMs&&endMs<=gap.endMs))continue;
    const prepared=calendarCreateDraft55(dayKey,now,minutes,durationMinutes);
    if(!prepared||Date.parse(prepared.startAt)!==startMs||
      Date.parse(prepared.endAt)!==endMs)continue;
    choices.push({startMinutes:minutes,startAt:prepared.startAt,
      endAt:prepared.endAt,
      timeLabel:timeLabel(start)+'–'+timeLabel(new Date(endMs))});
  }
  return choices;
}
