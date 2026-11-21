import type { CalendarEntry } from './activityMapCalendar46.ts';

export type NextConfirmedEvent49<T extends {
  id: string; start_at: string; end_at: string; status: string;
}> = {
  entry: CalendarEntry<T>;
  phase: 'happening' | 'starting-soon' | 'today' | 'upcoming';
  timing: string;
};

/**
 * Next Up v49.0: in-app heads-up only.
 * Source must be the authenticated calendar's Joined / Organizing events.
 * Saved plans are NOT reservations, and do not produce arrival reminders.
 * No push notification, scheduler, GPS or external calendar permission.
 */
export function nextConfirmedEvent49<T extends {
  id: string; start_at: string; end_at: string; status: string;
}>(
  entries: readonly CalendarEntry<T>[],
  now = Date.now(),
): NextConfirmedEvent49<T> | null {
  if (!Number.isFinite(now)) return null;

  let candidate: CalendarEntry<T> | null = null;
  let bestStart = Infinity;
  let bestEnd = Infinity;
  let bestActive = false;
  for (const entry of entries) {
    if (entry.kind === 'saved' || !entry.activity ||
      entry.activity.status !== 'ACTIVE') continue;
    const start = Date.parse(entry.activity.start_at);
    const end = Date.parse(entry.activity.end_at);
    if (!Number.isFinite(start) || !Number.isFinite(end) ||
      start >= end || end <= now) continue;
    const active = start <= now;
    if (!candidate || (active && !bestActive) ||
      (active && bestActive && (end < bestEnd ||
        (end === bestEnd && entry.activity.id < candidate.activity.id))) ||
      (!active && !bestActive && (start < bestStart ||
        (start === bestStart && entry.activity.id < candidate.activity.id)))) {
      candidate = entry; bestStart = start; bestEnd = end; bestActive = active;
    }
  }
  if (!candidate) return null;

  const startAt = Date.parse(candidate.activity.start_at);
  const minutes = Math.max(1, Math.ceil((startAt - now) / 60_000));
  const endingMinutes = Math.max(1,
    Math.ceil((Date.parse(candidate.activity.end_at) - now) / 60_000));
  const formatMinutes = (amount: number) => {
    if (amount < 60) return `${amount} min`;
    const hours = Math.floor(amount / 60), rest = amount % 60;
    if (hours < 24) return rest ? `${hours}h ${rest}m` : `${hours}h`;
    const days = Math.floor(hours / 24), remainder = hours % 24;
    return remainder ? `${days}d ${remainder}h` : `${days}d`;
  };
  if (bestActive) return {
    entry: candidate, phase: 'happening',
    timing: `Happening now · ends in ${formatMinutes(endingMinutes)}`,
  };
  if (minutes <= 30) return {
    entry: candidate, phase: 'starting-soon',
    timing: `Starts soon · in ${formatMinutes(minutes)}`,
  };
  if (minutes <= 24 * 60) return {
    entry: candidate, phase: 'today',
    timing: `Starts in ${formatMinutes(minutes)}`,
  };
  return {
    entry: candidate, phase: 'upcoming',
    timing: `Starts in ${formatMinutes(minutes)}`,
  };
}
