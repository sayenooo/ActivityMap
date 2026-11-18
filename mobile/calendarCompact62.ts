import type {DayTimeline51,DayTimelineRow51,TimelineEventActivity51}
  from './calendarDayTimeline51.ts';

/**
 * v62 progressive disclosure: the daily event view prioritizes actual
 * activities and shows 08:00–22:00 free gaps only on request.
 *
 * Completed activities still count as visible events even though they do
 * not reserve the next available start. Saved ★ is visible but tentative.
 * No calendar data is mutated, dropped, or stored by the presentation filter.
 */
export function calendarVisibleDayRows62<T extends TimelineEventActivity51>(
  timeline:DayTimeline51<T>,showFreeGaps=false,
):DayTimelineRow51<T>[]{
  if(!timeline||!Array.isArray(timeline.rows))return [];
  return showFreeGaps?[...timeline.rows]:
    timeline.rows.filter(row=>row.type==='event');
}
export function calendarVisibleEventCount62<T extends TimelineEventActivity51>(
  timeline:DayTimeline51<T>,
):number{
  return calendarVisibleDayRows62(timeline,false).length;
}
