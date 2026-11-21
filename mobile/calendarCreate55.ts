import {blankDraft,localTimestamp} from './organizerValidation.ts';
import type {Draft} from './organizerValidation.ts';
import {localDayFromKey,localDayKey} from './activityMapCalendar46.ts';

/** A calendar shortcut prepares an unsaved local draft; it never publishes. */
export type CalendarCreateResult55={
  draft:Draft;
  selectedDay:string;
  startAt:string;
  endAt:string;
};
export type CalendarCreateAvailability55={
  enabled:boolean;
  reason:string;
};

/**
 * The backend allows publishing with start strictly in the future and no
 * more than 14x24h away. Match that policy at click time, not just render.
 * Device local 17:00 defaults to two hours; for today after 17:00 snap the
 * start to the next 30-minute slot. Never silently move to another day.
 */
export function calendarCreateDraft55(
  dayKey:string,now=Date.now(),startMinutes?:number,durationMinutes?:number,
):CalendarCreateResult55|null{
  const day=localDayFromKey(dayKey);
  if(!day||!Number.isFinite(now))return null;
  // v59 permits deliberate durations only from the visual grid.
  // Without an explicit duration, preserve the v55/v56/v57 08–20
  // two-hour shortcut and all previous call semantics exactly.
  const supportedDurations=[30,60,90,120,180,240];
  if(durationMinutes!==undefined&&
    (!Number.isSafeInteger(durationMinutes)||
      !supportedDurations.includes(durationMinutes)||startMinutes===undefined))return null;
  const chosenDuration=durationMinutes??120;
  const lastStart=durationMinutes===undefined?1200:1320-chosenDuration;
  if(startMinutes!==undefined&&
    (!Number.isSafeInteger(startMinutes)||startMinutes<480||
      startMinutes>lastStart||startMinutes%30!==0))return null;
  const minutes=startMinutes??17*60;
  const start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),
    Math.floor(minutes/60),minutes%60,0,0);
  if(startMinutes===undefined&&start.getTime()<now+10*60_000){
    const soon=new Date(Math.ceil((now+10*60_000)/1_800_000)*1_800_000);
    if(localDayKey(soon)!==dayKey)return null;
    start.setTime(soon.getTime());
  }
  if(startMinutes!==undefined&&
    (start.getHours()!==Math.floor(minutes/60)||start.getMinutes()!==minutes%60||
      start.getTime()<=now+10*60_000))return null;
  if(localDayKey(start)!==dayKey||start.getTime()<=now||
    start.getTime()>now+14*24*60*60*1000)return null;
  const end=new Date(start.getTime()+chosenDuration*60*1000);
  const draft=blankDraft();
  return {selectedDay:dayKey,startAt:localTimestamp(start),endAt:localTimestamp(end),
    draft:{...draft,startAt:localTimestamp(start),endAt:localTimestamp(end),
      checkInOpensAt:localTimestamp(new Date(start.getTime()-15*60_000)),
      checkInClosesAt:localTimestamp(new Date(start.getTime()+30*60_000))}};
}
export function calendarCreateAvailability55(dayKey:string,now=Date.now()):CalendarCreateAvailability55{
  if(!localDayFromKey(dayKey))return {enabled:false,reason:'Choose a valid date.'};
  if(calendarCreateDraft55(dayKey,now))
    return {enabled:true,reason:'Starts at 17:00 local time, or the next available half-hour today. You can change it.'};
  const day=localDayFromKey(dayKey)!;
  const today=localDayKey(now);
  if(dayKey<today)return {enabled:false,reason:'Choose today or a future date.'};
  if(dayKey===today)return {enabled:false,reason:'No starting time remains today. Choose another day.'};
  return {enabled:false,reason:'Events must start within the next 14 days.'};
}
