import type { ExploreSortMode, ExploreTimeFilter } from './exploreFilters.ts';

/** Concise, truthful summary for collapsed Explore filters. No server state. */
export type CompactFilterSummary = {
  activeCount: number;
  text: string;
};

export function summarizeExploreFilters(
  timeFilter: ExploreTimeFilter,
  registrationOpenOnly: boolean,
  sortMode: ExploreSortMode,
): CompactFilterSummary {
  const parts: string[] = [];
  if (timeFilter === 'now') parts.push('Happening now');
  else if (timeFilter === 'today') parts.push('Today');
  else if (timeFilter === 'week') parts.push('Next 7 days');
  if (registrationOpenOnly) parts.push('Registration open');
  if (sortMode === 'soonest') parts.push('Soonest');
  else if (sortMode === 'title') parts.push('A–Z');
  return {
    activeCount: parts.length,
    text: parts.length ? parts.join(' · ') : 'Any time · Best match',
  };
}
