import {calendarWeekDays50} from './calendarWeek50.ts';
import {calendarDurationChoices59,isCalendarDuration59} from './calendarDuration59.ts';
import {buildDayTimeline51} from './calendarDayTimeline51.ts';
import {localDayKey} from './activityMapCalendar46.ts';
import type {CalendarEntry} from './activityMapCalendar46.ts';
import type {TimelineEventActivity51} from './calendarDayTimeline51.ts';
import type {TimelineGapChoice57} from './timelineGapChoices57.ts';

export type WeekPeriod60='morning'|'afternoon'|'evening';
export type WeekPeriodSummary60={
  key:WeekPeriod60;
  label:string;
  count:number;
  first:TimelineGapChoice57|null;
};
export type WeekDaySummary60={
  dayKey:string;
  weekday:string;
  day:number;
  total:number;
  bookedCount:number;
  savedCount:number;
  past:boolean;
  periods:WeekPeriodSummary60[];
};
export type WeekAvailability60={
  durationMinutes:number;
  days:WeekDaySummary60[];
  totalStarts:number;
  daysWithStarts:number;
};

const PERIODS60=[
  {key:'morning',label:'Morning',start:480,end:720},
  {key:'afternoon',label:'Afternoon',start:720,end:1020},
  {key:'evening',label:'Evening',start:1020,end:1320},
] as const;

/**
 * One Monday–Sunday view of eligible event STARTS within ActivityMap only.
 * A count is the number of independently selectable 30-minute-aligned
 * starting times for the chosen duration, NOT unbooked half-hours.
 *
 * The existing v59 helper checks each full activity duration against
 * ACTIVE joined/organized bookings, the 10-minute safety buffer, local
 * calendar instants, and the strict 14-day publication horizon.
 * Saved ★ plans never block these starts. Empty/invalid days are not
 * presented as verified availability.
 */
export function calendarWeekAvailability60<T extends TimelineEventActivity51>(
  entries:readonly CalendarEntry<T>[],selectedDayKey:string,
  now:number,durationMinutes:number,
):WeekAvailability60{
  const empty:WeekAvailability60={durationMinutes,days:[],
    totalStarts:0,daysWithStarts:0};
  if(!Number.isFinite(now)||!isCalendarDuration59(durationMinutes))return empty;
  const week=calendarWeekDays50(selectedDayKey);
  if(week.length!==7)return empty;
  const todayKey=localDayKey(now);
  const days=week.map(day=>{
    const choices=calendarDurationChoices59(
      entries,day.key,now,durationMinutes);
    const timeline=buildDayTimeline51(entries,day.key);
    const periods=PERIODS60.map(period=>{
      const matches=choices.filter(slot=>
        slot.startMinutes>=period.start&&slot.startMinutes<period.end);
      return {key:period.key,label:period.label,
        count:matches.length,first:matches[0]??null};
    });
    return {dayKey:day.key,weekday:day.weekday,day:day.day,
      total:choices.length,bookedCount:timeline.bookedCount,
      savedCount:timeline.savedCount,past:day.key<todayKey,periods};
  });
  return {durationMinutes,days,
    totalStarts:days.reduce((sum,day)=>sum+day.total,0),
    daysWithStarts:days.filter(day=>day.total>0).length};
}
