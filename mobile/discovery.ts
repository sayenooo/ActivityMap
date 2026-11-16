/**
 * Client-side filtering for the Explore map. The server enforces the same
 * visibility rules; this prevents cached past or canceled events from being
 * shown until the next network request completes.
 */
export type DiscoverableActivity = {
  title: string;
  description: string;
  category: string;
  location_name: string;
  end_at: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};

export function filterDiscoverableActivities<T extends DiscoverableActivity>(
  items: T[], category: string, search: string, now = Date.now(),
): T[] {
  const wantedCategory = category.trim().toLowerCase();
  const wantedText = search.trim().toLowerCase();
  return items.filter(activity => {
    const end = Date.parse(activity.end_at);
    if (activity.status !== 'ACTIVE' || !Number.isFinite(end) || end <= now) return false;
    if (!activity.category.toLowerCase().includes(wantedCategory)) return false;
    return [activity.title, activity.description, activity.category, activity.location_name]
      .join(' ').toLowerCase().includes(wantedText);
  });
}
