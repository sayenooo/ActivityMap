import { exploreSearchTerms, normalizeExploreText } from './discovery.ts';

/** Explore-only local presentation filters. Server visibility stays authoritative. */
export type ExploreTimeFilter = 'all' | 'now' | 'today' | 'week';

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
    if (!Number.isFinite(starts) || !Number.isFinite(ends) ||
        starts >= ends || ends <= now) return false;
    // v90: ongoing means the exact event interval contains the current instant.
    // Registration status is deliberately independent of this time filter.
    if (filter === 'now') return starts <= now && now < ends;
    if (filter === 'today')
      return starts < tomorrow.getTime() && ends > today.getTime();
    if (filter === 'week') return starts < horizon;
    return false;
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

type SearchableEvent = ScheduledEvent & {
  title: string; description: string; category: string; location_name: string;
};

/** Reorder already filtered events by relevance; ties retain chronological order. */
export function rankExploreSearch<T extends SearchableEvent>(events: T[], search: string): T[] {
  const query = normalizeExploreText(search);
  const terms = exploreSearchTerms(search);
  if (!terms.length) return events;
  const score = (event: T): number => {
    const title = normalizeExploreText(event.title);
    if (title === query) return 0;
    if (title.startsWith(query)) return 1;
    if (title.includes(query)) return 2;
    const location = normalizeExploreText(event.location_name);
    const category = normalizeExploreText(event.category);
    const description = normalizeExploreText(event.description);
    const matches = (text: string) => terms.filter(term => text.includes(term)).length;
    return 10 + (terms.length - matches(title)) * 10 +
      (terms.length - matches(location)) * 3 +
      (terms.length - matches(category)) * 2 +
      (terms.length - matches(description));
  };
  return events.map((event, index) => ({ event, index, relevance: score(event) }))
    .sort((a, b) => a.relevance - b.relevance || a.index - b.index)
    .map(entry => entry.event);
}


/** Discovery-only sort and open-registration preference. No backend writes. */
export type ExploreSortMode = 'relevance' | 'soonest' | 'title';

type RegistrationEvent = ScheduledEvent & {
  registration_open: boolean;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

/** Open registration is a server status, not a promise of a remaining seat. */
export function filterExploreJoinable<T extends RegistrationEvent>(
  events: T[], enabled: boolean, now = Date.now(),
): T[] {
  if (!enabled) return events;
  if (!Number.isFinite(now)) return [];
  return events.filter(event => event.status === 'ACTIVE' &&
    event.registration_open === true && Number.isFinite(Date.parse(event.end_at)) &&
    Date.parse(event.end_at) > now);
}

/**
 * Default preserves v20.0 search relevance, with chronological ties.
 * "Soonest" overrides search relevance; "A–Z" sorts by normalized title.
 */
export function sortExploreResults<T extends SearchableEvent>(
  events: T[], mode: ExploreSortMode,
): T[] {
  if (mode === 'relevance') return events;
  if (mode === 'soonest') return sortExploreActivities(events);
  return [...events].sort((a, b) => {
    const compare = normalizeExploreText(a.title).localeCompare(normalizeExploreText(b.title));
    if (compare) return compare;
    const aStart = Date.parse(a.start_at);
    const bStart = Date.parse(b.start_at);
    const left = Number.isFinite(aStart) ? aStart : Number.POSITIVE_INFINITY;
    const right = Number.isFinite(bStart) ? bStart : Number.POSITIVE_INFINITY;
    return left === right ? a.id.localeCompare(b.id) : left - right;
  });
}
