import { localDayFromKey, localDayKey, eventsOnCalendarDay } from './activityMapCalendar46.ts';
import type { CalendarEntry } from './activityMapCalendar46.ts';

export type CalendarAgendaCounts = {
  total: number;
  joined: number;
  organized: number;
  saved: number;
  overlapIds: string[];
  overlapPairs: number;
};

/**
 * Smart Calendar v48.0. Compare real member / organizer commitments within the
 * displayed local-day interval. Tentative Saved plans appear in total, but
 * never trigger "booked event overlap" warnings.
 * Intervals are half-open: [start, end). Back-to-back events are safe.
 */
export function calendarDayAgenda48<T extends {
  id: string; start_at: string; end_at: string; status: string;
}>(entries: readonly CalendarEntry<T>[], dayKey: string): CalendarAgendaCounts {
  const result: CalendarAgendaCounts = {
    total: 0, joined: 0, organized: 0, saved: 0, overlapIds: [], overlapPairs: 0,
  };
  const dayStart = localDayFromKey(dayKey);
  if (!dayStart) return result;
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const rows = eventsOnCalendarDay(entries, dayKey);
  result.total = rows.length;
  for (const row of rows) result[row.kind] += 1;

  const commitments = rows.filter(row => row.kind !== 'saved')
    .map(row => ({
      id: row.activity.id,
      start: Math.max(Date.parse(row.activity.start_at), dayStart.getTime()),
      end: Math.min(Date.parse(row.activity.end_at), dayEnd.getTime()),
    }))
    .filter(row => Number.isFinite(row.start) && Number.isFinite(row.end) &&
      row.start < row.end)
    .sort((a,b) => a.start - b.start || a.id.localeCompare(b.id));

  const overlapping = new Set<string>();
  for (let i=0;i<commitments.length;i++) {
    const left=commitments[i];
    for(let j=i+1;j<commitments.length;j++) {
      const right=commitments[j];
      if(right.start>=left.end) break;
      result.overlapPairs+=1;
      overlapping.add(left.id);
      overlapping.add(right.id);
    }
  }
  result.overlapIds=[...overlapping].sort();
  return result;
}

/** Find next planned date including an event that is already underway. */
export function nextCalendarAgendaDay48<T extends {
  id: string; start_at: string; end_at: string; status: string;
}>(entries: readonly CalendarEntry<T>[], now=Date.now()): string | null {
  if (!Number.isFinite(now)) return null;
  let nextStart=Infinity;
  for (const {activity} of entries) {
    // A completed/cancelled item may remain visible in historical Calendar,
    // but it must not be advertised as the next upcoming booking.
    if (activity.status !== 'ACTIVE') continue;
    const start=Date.parse(activity.start_at),end=Date.parse(activity.end_at);
    if (!Number.isFinite(start) || !Number.isFinite(end) ||
        end<=now || end<=start || start>=nextStart) continue;
    nextStart=start;
  }
  if (!Number.isFinite(nextStart)) return null;
  return localDayKey(Math.max(now,nextStart));
}
