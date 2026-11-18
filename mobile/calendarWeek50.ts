import { localDayFromKey, localDayKey } from './activityMapCalendar46.ts';

/** Calendar Week v50.0: seven device-local days, Monday through Sunday. */
export type CalendarWeekDay50 = {
  key: string;
  day: number;
  weekday: string;
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function calendarWeekDays50(dayKey: string): CalendarWeekDay50[] {
  const date = localDayFromKey(dayKey);
  if (!date) return [];
  // Use local noon, not UTC milliseconds, to survive DST and timezone changes.
  const monday = new Date(date.getFullYear(), date.getMonth(),
    date.getDate() - ((date.getDay() + 6) % 7), 12);
  return WEEKDAYS.map((weekday, index) => {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index, 12);
    return {key: localDayKey(day), day: day.getDate(), weekday};
  });
}

export function shiftCalendarWeek50(dayKey: string, offset: number): string | null {
  const date = localDayFromKey(dayKey);
  if (!date || !Number.isInteger(offset) || Math.abs(offset) > 520) return null;
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset * 7, 12);
  return localDayKey(shifted) || null;
}

export function calendarWeekLabel50(dayKey: string): string {
  const days = calendarWeekDays50(dayKey);
  if (!days.length) return '';
  const first = localDayFromKey(days[0].key);
  const last = localDayFromKey(days[6].key);
  if (!first || !last) return '';
  const start = first.toLocaleDateString('en-US', {month:'short', day:'numeric'});
  const end = last.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
  return `${start} – ${end}`;
}
