/**
 * Client-side filtering for Explore. The server is authoritative for visibility;
 * keep filtering the loaded list so cancelled/expired cached events disappear.
 */
export type DiscoverableActivity = {
  title: string;
  description: string;
  category: string;
  location_name: string;
  end_at: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

/** Fold case, accents and extra spaces without storing query history. */
export function normalizeExploreText(text: string): string {
  if (typeof text !== 'string') return '';
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase().replace(/["'“”‘’]/g, '')
    .replace(/[\u2010-\u2015\/_,.;:!?()[\]{}-]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function exploreSearchTerms(search: string): string[] {
  const folded = normalizeExploreText(search);
  // Reject pathological searches rather than silently ignoring query terms.
  if (folded.length > 120) return [];
  return folded ? folded.split(' ').filter(Boolean) : [];
}

export function filterDiscoverableActivities<T extends DiscoverableActivity>(
  items: T[], category: string, search: string, now = Date.now(),
): T[] {
  if (!Number.isFinite(now) || !Array.isArray(items)) return [];
  const wantedCategory = typeof category === 'string' ? category.trim().toLocaleLowerCase() : '';
  const wantedText = normalizeExploreText(search);
  if (wantedText.length > 120) return [];
  const terms = exploreSearchTerms(search);
  return items.filter(activity => {
    if (!activity || typeof activity !== 'object') return false;
    const end = Date.parse(activity.end_at);
    if (activity.status !== 'ACTIVE' || !Number.isFinite(end) || end <= now) return false;
    if (wantedCategory && (typeof activity.category !== 'string' || activity.category.trim().toLocaleLowerCase() !== wantedCategory)) return false;
    if (!terms.length) return true;
    const haystack = normalizeExploreText([
      activity.title, activity.description, activity.category, activity.location_name,
    ].join(' '));
    // All words must match, but can appear in any order and in different fields.
    return terms.every(term => haystack.includes(term));
  });
}
