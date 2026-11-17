import { normalizeExploreText } from './discovery.ts';

/** Organizer List v30.0 is local-only: server /me/organized remains authoritative. */
export type OrganizedEventFilter = 'all' | 'active' | 'history';
export type OrganizedEventItem = {
  id: string; title: string; location_name: string; category: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  start_at: string; end_at: string;
};

function activeAt<T extends OrganizedEventItem>(activity: T, now: number): boolean {
  const ends = Date.parse(activity.end_at);
  return activity.status === 'ACTIVE' && Number.isFinite(ends) && ends > now;
}

/**
 * Active (including in-progress) first, soonest starting first; past and
 * cancelled afterward, most recent finish first. Never mutate fetched data.
 */
export function filterOrganizedEvents<T extends OrganizedEventItem>(
  events: readonly T[], query: string, filter: OrganizedEventFilter, now = Date.now(),
): T[] {
  if (!Number.isFinite(now)) return [];
  const normalizedQuery = normalizeExploreText(query);
  if (normalizedQuery.length > 120) return [];
  const terms = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];
  return events.filter(event => {
    const active = activeAt(event, now);
    if (filter === 'active' && !active) return false;
    if (filter === 'history' && active) return false;
    const searchable = normalizeExploreText(
      [event.title, event.location_name, event.category].join(' '));
    return terms.every(term => searchable.includes(term));
  }).sort((a, b) => {
    const aActive = activeAt(a, now), bActive = activeAt(b, now);
    if (aActive !== bActive) return aActive ? -1 : 1;
    if (aActive) {
      const aStart = Date.parse(a.start_at), bStart = Date.parse(b.start_at);
      const aTime = Number.isFinite(aStart) ? aStart : Number.POSITIVE_INFINITY;
      const bTime = Number.isFinite(bStart) ? bStart : Number.POSITIVE_INFINITY;
      return aTime === bTime ? a.id.localeCompare(b.id) : aTime - bTime;
    }
    const aEnd = Date.parse(a.end_at), bEnd = Date.parse(b.end_at);
    const aTime = Number.isFinite(aEnd) ? aEnd : Number.NEGATIVE_INFINITY;
    const bTime = Number.isFinite(bEnd) ? bEnd : Number.NEGATIVE_INFINITY;
    return aTime === bTime ? a.id.localeCompare(b.id) : bTime - aTime;
  });
}
