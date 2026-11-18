import {localDayFromKey,localDayKey} from './activityMapCalendar46.ts';
import type {CalendarEntry} from './activityMapCalendar46.ts';
import {buildDayTimeline51} from './calendarDayTimeline51.ts';
import type {TimelineEventActivity51} from './calendarDayTimeline51.ts';
import {timelineGapChoices57} from './timelineGapChoices57.ts';
import {calendarDurationChoices59,isCalendarDuration59} from './calendarDuration59.ts';
import type {TimelineGapChoice57} from './timelineGapChoices57.ts';

export type HourGridCell58={
  minutes:number;
  label:string;
  status:'available'|'busy'|'short'|'past'|'end-only';
  saved:boolean;
  choice:TimelineGapChoice57|null;
};
export type HourGridHour58={hourLabel:string;cells:[HourGridCell58,HourGridCell58]};
export type HourGridModel58={rows:HourGridHour58[];choices:TimelineGapChoice57[]};

const pad=(value:number)=>String(value).padStart(2,'0');
const HALF_HOUR_MS=30*60_000;

/**
 * Renders the entire 08:00–22:00 day in local half-hour blocks, but only
 * offers a start if the v57 two-hour gap selection validates it. Booked,
 * Saved ★, past and end-only segments remain visible and non-selectable.
 * This is ActivityMap membership, not device/external calendar availability.
 */
export function buildCalendarHourGrid58<T extends TimelineEventActivity51>(
  entries:readonly CalendarEntry<T>[],dayKey:string,now=Date.now(),durationMinutes=120,
):HourGridModel58{
  const empty:HourGridModel58={rows:[],choices:[]};
  const day=localDayFromKey(dayKey);
  if(!day||!Number.isFinite(now)||!isCalendarDuration59(durationMinutes))return empty;
  const timeline=buildDayTimeline51(entries,dayKey);
  const choices=durationMinutes===120?
    timeline.rows.flatMap(row=>row.type==='gap'?
      timelineGapChoices57(row,dayKey,now):[]):
    calendarDurationChoices59(entries,dayKey,now,durationMinutes);
  const byStart=new Map(choices.map(choice=>[choice.startMinutes,choice]));
  const events=timeline.rows.filter(row=>row.type==='event');
  const rows:HourGridHour58[]=[];
  for(let hour=8;hour<22;hour++){
    const cells:HourGridCell58[]=[];
    for(const minute of [0,30]){
      const minutes=hour*60+minute;
      const start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),hour,minute);
      const timestamp=start.getTime();
      // Do not present normalized/nonexistent local times (DST transitions).
      if(localDayKey(start)!==dayKey||start.getHours()!==hour||
        start.getMinutes()!==minute)return empty;
      const booked=events.some(row=>row.entry.kind!=='saved'&&
        row.entry.activity.status==='ACTIVE'&&
        row.startMs<timestamp+HALF_HOUR_MS&&row.endMs>timestamp);
      const saved=events.some(row=>row.entry.kind==='saved'&&
        row.startMs<timestamp+HALF_HOUR_MS&&row.endMs>timestamp);
      const choice=byStart.get(minutes)??null;
      const status:HourGridCell58['status']=booked?'busy':
        choice?'available':minutes>1320-durationMinutes?'end-only':
        timestamp<=now+10*60_000?'past':'short';
      cells.push({minutes,label:pad(hour)+':'+pad(minute),status,saved,choice});
    }
    rows.push({hourLabel:pad(hour)+':00',
      cells:[cells[0],cells[1]]});
  }
  return {rows,choices};
}
