import { filterExploreJoinable, filterExploreTime } from './exploreFilters.ts';
import type { ExploreSortMode, ExploreTimeFilter } from './exploreFilters.ts';

/** Quick Discover v42.0: client-side shortcuts over server-visible activities. */
export type QuickDiscoverPreset = 'all' | 'today' | 'week' | 'open';
export type QuickDiscoverSettings = {
  time: ExploreTimeFilter;
  registrationOpenOnly: boolean;
  sort: ExploreSortMode;
};
export type QuickDiscoverEvent = {
  id: string;
  start_at: string;
  end_at: string;
  registration_open: boolean;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

export const QUICK_DISCOVER_PRESETS: ReadonlyArray<{
  id: QuickDiscoverPreset;
  label: string;
  accessibilityHint: string;
}> = [
  { id: 'all', label: 'All', accessibilityHint: 'All matching events, best match order' },
  { id: 'today', label: 'Today', accessibilityHint: 'Events happening today, soonest first' },
  { id: 'week', label: 'Next 7 days', accessibilityHint: 'Upcoming seven days, soonest first' },
  { id: 'open', label: 'Registration open', accessibilityHint: 'Open registrations, not guaranteed available places' },
];

const presets: Record<QuickDiscoverPreset, QuickDiscoverSettings> = {
  all: { time: 'all', registrationOpenOnly: false, sort: 'relevance' },
  today: { time: 'today', registrationOpenOnly: false, sort: 'soonest' },
  week: { time: 'week', registrationOpenOnly: false, sort: 'soonest' },
  open: { time: 'all', registrationOpenOnly: true, sort: 'soonest' },
};

/** Applying a quick pick changes only date, registration and sort preferences. */
export function quickDiscoverSettings(preset: QuickDiscoverPreset): QuickDiscoverSettings {
  return { ...presets[preset] };
}

/** A manually customized filter combination is not mislabeled as a preset. */
export function selectedQuickDiscoverPreset(
  settings: QuickDiscoverSettings,
): QuickDiscoverPreset | null {
  for (const preset of QUICK_DISCOVER_PRESETS) {
    const match = presets[preset.id];
    if (settings.time === match.time &&
      settings.registrationOpenOnly === match.registrationOpenOnly &&
      settings.sort === match.sort) return preset.id;
  }
  return null;
}

/** Counts only already-discoverable events (and the caller's current search/favorites). */
export function quickDiscoverCounts<T extends QuickDiscoverEvent>(
  visibleEvents: T[], now: number,
): Record<QuickDiscoverPreset, number> {
  if (!Number.isFinite(now)) return { all: 0, today: 0, week: 0, open: 0 };
  return {
    all: visibleEvents.length,
    today: filterExploreTime(visibleEvents, 'today', now).length,
    week: filterExploreTime(visibleEvents, 'week', now).length,
    open: filterExploreJoinable(visibleEvents, true, now).length,
  };
}
