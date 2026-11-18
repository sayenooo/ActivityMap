import type { MyEventParticipation, MyEventRow } from './myEvents.ts';

export type MyEventsScheduleConflicts = {
  eventIds: Set<string>;
  pairCount: number;
  overlappingTitles: Map<string, string[]>;
};

/**
 * Schedule Conflicts v45.0.
 * Compare only authenticated, active /me/activities memberships supplied by
 * groupMyEvents(). No new API, device calendar read, or location access.
 *
 * Intervals are [start, end): back-to-back activities are not conflicts.
 * Invalid dates, ended activities and departed memberships are discarded.
 */
export function findMyEventsScheduleConflicts<T extends MyEventParticipation>(
  upcoming: readonly MyEventRow<T>[],
  now = Date.now(),
): MyEventsScheduleConflicts {
  const eventIds = new Set<string>();
  const overlappingTitles = new Map<string, string[]>();
  if (!Number.isFinite(now)) return { eventIds, pairCount: 0, overlappingTitles };

  const seen = new Set<string>();
  const events = upcoming.flatMap(row => {
    const event = row.activity;
    if (!event || !row.activity_id || event.id !== row.activity_id ||
        row.left_at !== null || event.status !== 'ACTIVE' ||
        seen.has(row.activity_id)) return [];
    const starts = Date.parse(event.start_at);
    const ends = Date.parse(event.end_at);
    if (!Number.isFinite(starts) || !Number.isFinite(ends) ||
        starts >= ends || ends <= now) return [];
    seen.add(row.activity_id);
    return [{ id: row.activity_id, title: event.title, starts, ends }];
  }).sort((a, b) => a.starts - b.starts || a.id.localeCompare(b.id));

  let pairCount = 0;
  for (let i = 0; i < events.length; i += 1) {
    const first = events[i];
    for (let j = i + 1; j < events.length; j += 1) {
      const second = events[j];
      if (second.starts >= first.ends) break;
      // The ordered sweep guarantees second.ends > first.starts because
      // both events have valid, nonzero durations.
      pairCount += 1;
      eventIds.add(first.id);
      eventIds.add(second.id);
      const firstTitles = overlappingTitles.get(first.id) ?? [];
      firstTitles.push(second.title);
      overlappingTitles.set(first.id, firstTitles);
      const secondTitles = overlappingTitles.get(second.id) ?? [];
      secondTitles.push(first.title);
      overlappingTitles.set(second.id, secondTitles);
    }
  }
  return { eventIds, pairCount, overlappingTitles };
}
