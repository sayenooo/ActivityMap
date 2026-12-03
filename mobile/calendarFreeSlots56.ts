import {localDayFromKey,localDayKey} from './activityMapCalendar46.ts';
import type {CalendarEntry} from './activityMapCalendar46.ts';

/** A suggestion is free only against loaded, confirmed ActivityMap bookings. */
export type CalendarFreeSlot56={
  startMinutes:number;
  endMinutes:number;
  startAt:string;
  endAt:string;
  label:string;
  period:'Morning'|'Afternoon'|'Evening';
};

const DURATION_MS=2*60*60_000;
const START_HOUR=8;
const LAST_START_HOUR=20;

type ActivityTimes={id:string;start_at:string;end_at:string;status:string};

function timeLabel(date:Date):string{
  return String(date.getHours()).padStart(2,'0')+':'+
    String(date.getMinutes()).padStart(2,'0');
}

/** The same test used by v52: touching endpoints are not conflicts. */
export function slotHasConflict56(
  start:number,end:number,
  bookings:readonly {start:number;end:number}[],
):boolean{
  return bookings.some(item=>start<item.end&&end>item.start);
}

/**
 * Up to one morning, afternoon and evening suggestion. Never treat Saved ★
 * plans as confirmed bookings; never include cancelled/completed commitments.
 * Keep browser/local-device calendar boundaries rather than assuming UTC/KST.
 * This does not inspect the user's other calendars or guarantee future free time.
 */
export function calendarFreeSlots56<T extends ActivityTimes>(
  entries:readonly CalendarEntry<T>[],
  dayKey:string,now=Date.now(),
):CalendarFreeSlot56[]{
  const day=localDayFromKey(dayKey);
  if(!day||!Number.isFinite(now)||!Array.isArray(entries))return [];
  const nextDay=new Date(day.getFullYear(),day.getMonth(),day.getDate()+1);
  const startOfDay=day.getTime(),endOfDay=nextDay.getTime();
  const bookings:{start:number;end:number}[]=[];
  for(const row of entries){
    if(!row||row.kind==='saved'||!row.activity||
      row.activity.status!=='ACTIVE')continue;
    const start=Date.parse(row.activity.start_at);
    const end=Date.parse(row.activity.end_at);
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||
      start>=endOfDay||end<=startOfDay)continue;
    bookings.push({start,end});
  }
  const possibilities:CalendarFreeSlot56[]=[];
  for(let minutes=START_HOUR*60;minutes<=LAST_START_HOUR*60;minutes+=30){
    const hour=Math.floor(minutes/60),minute=minutes%60;
    const start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),hour,minute);
    // DST nonexistent wall-clock slots must not be silently shifted.
    if(localDayKey(start)!==dayKey||
      start.getHours()!==hour||start.getMinutes()!==minute)continue;
    const startMs=start.getTime(),endMs=startMs+DURATION_MS;
    // Suggestions stay ahead of now; any other time can be typed manually.
    if(startMs<=now+10*60_000||
      slotHasConflict56(startMs,endMs,bookings))continue;
    const end=new Date(endMs);
    const period=minutes<12*60?'Morning':minutes<16*60?'Afternoon':'Evening';
    possibilities.push({startMinutes:minutes,endMinutes:minutes+120,
      startAt:start.toISOString(),endAt:end.toISOString(),
      label:timeLabel(start)+'–'+timeLabel(end),period});
  }
  const results:CalendarFreeSlot56[]=[];
  for(const [period,preferred] of [
    ['Morning',10*60],['Afternoon',14*60],['Evening',18*60],
  ] as const){
    const options=possibilities.filter(item=>item.period===period);
    options.sort((a,b)=>Math.abs(a.startMinutes-preferred)-
      Math.abs(b.startMinutes-preferred)||a.startMinutes-b.startMinutes);
    if(options[0])results.push(options[0]);
  }
  return results;
}
