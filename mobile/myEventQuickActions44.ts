import { calendarDraftUrlForActivity } from './activityCalendar.ts';
import { directionsUrlForActivity } from './activityDirections.ts';
import type { MyEventActivity } from './myEvents.ts';

/**
 * My Events Quick Actions v44.0.
 * Only already-authorized /me/activities rows reach this helper.
 * Show external links only for active, unexpired events; never infer a GPS origin.
 */
export function myEventQuickActions(
  activity: MyEventActivity | null | undefined,
  now = Date.now(),
): { directionsUrl: string | null; calendarUrl: string | null } {
  const unavailable = { directionsUrl: null, calendarUrl: null };
  if (!activity || activity.status !== 'ACTIVE' || !Number.isFinite(now)) return unavailable;
  const endAt = Date.parse(activity.end_at);
  if (!Number.isFinite(endAt) || endAt <= now) return unavailable;

  const calendarUrl = calendarDraftUrlForActivity(activity, now);
  const lat = activity.latitude;
  const lon = activity.longitude;
  const directionsUrl = typeof lat === 'number' && typeof lon === 'number'
    ? directionsUrlForActivity({ id: activity.id, latitude: lat, longitude: lon })
    : null;
  return { directionsUrl, calendarUrl };
}
