import {localDayFromKey,localDayKey} from './activityMapCalendar46.ts';
import {calendarCreateDraft55} from './calendarCreate55.ts';
import type {DayTimelineGap51} from './calendarDayTimeline51.ts';

export type TimelineGapChoice57={
  startMinutes:number;
  startAt:string;
  endAt:string;
  timeLabel:string;
};

const TWO_HOURS=2*60*60_000;
const FIRST_HOUR=8;
const LAST_START_HOUR=20;
function clock57(date:Date):string{
  return String(date.getHours()).padStart(2,'0')+':'+
    String(date.getMinutes()).padStart(2,'0');
}

/**
 * V57 offers every exact 30-minute-aligned, two-hour start entirely inside
 * this confirmed ActivityMap gap, within the v55 creation horizon.
 * Device-local clocks are validated against the actual Date value to avoid
 * DST-normalized/nonexistent times. This is not external-calendar availability.
 */
export function timelineGapChoices57(
  gap:DayTimelineGap51,dayKey:string,now=Date.now(),
):TimelineGapChoice57[]{
  if(!gap||gap.type!=='gap'||!Number.isFinite(gap.startMs)||
    !Number.isFinite(gap.endMs)||gap.startMs>=gap.endMs||
    !Number.isFinite(now))return [];
  const day=localDayFromKey(dayKey);
  if(!day)return [];
  const results:TimelineGapChoice57[]=[];
  for(let minutes=FIRST_HOUR*60;minutes<=LAST_START_HOUR*60;minutes+=30){
    const hour=Math.floor(minutes/60),minute=minutes%60;
    const start=new Date(day.getFullYear(),day.getMonth(),day.getDate(),hour,minute);
    const instant=start.getTime();
    if(localDayKey(start)!==dayKey||start.getHours()!==hour||
      start.getMinutes()!==minute||instant<gap.startMs||
      instant+TWO_HOURS>gap.endMs)continue;
    // Single source of truth for the 10-minute buffer, valid-day and 14-day
    // publication limits. Exact v56 slots may not fall back to 17:00.
    const prepared=calendarCreateDraft55(dayKey,now,minutes);
    if(!prepared||Date.parse(prepared.startAt)!==instant)continue;
    const end=new Date(instant+TWO_HOURS);
    results.push({startMinutes:minutes,startAt:prepared.startAt,
      endAt:prepared.endAt,
      timeLabel:clock57(start)+'–'+clock57(end)});
  }
  return results;
}
