/** Explore-only local presentation filters. Server visibility stays authoritative. */
export type ExploreTimeFilter = 'all' | 'today' | 'week';

type ScheduledEvent = { id: string; start_at: string; end_at: string };

export function filterExploreTime<T extends ScheduledEvent>(
  events: T[], filter: ExploreTimeFilter, now = Date.now(),
): T[] {
  if (filter === 'all') return events;
  const today = new Date(now);
  if (!Number.isFinite(today.getTime())) return [];
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today.getTime());
  tomorrow.setDate(today.getDate() + 1);
  const horizon = now + 7 * 24 * 60 * 60 * 1000;

  return events.filter(event => {
    const starts = Date.parse(event.start_at);
    const ends = Date.parse(event.end_at);
    if (!Number.isFinite(starts) || !Number.isFinite(ends) || ends <= now) return false;
    return filter === 'today'
      ? starts < tomorrow.getTime() && ends > today.getTime()
      : starts < horizon;
  });
}

/** Deterministic soonest-first ordering; never mutate the API/cache array. */
export function sortExploreActivities<T extends ScheduledEvent>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const aStart = Date.parse(a.start_at);
    const bStart = Date.parse(b.start_at);
    const aTime = Number.isFinite(aStart) ? aStart : Number.POSITIVE_INFINITY;
    const bTime = Number.isFinite(bStart) ? bStart : Number.POSITIVE_INFINITY;
    return aTime - bTime || a.id.localeCompare(b.id);
  });
}
