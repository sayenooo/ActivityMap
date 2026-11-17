/** Honest, device-local timing labels for discoverable activity cards. */
export type CardTimeBadge = {
  label: 'Happening now' | 'Starting soon' | 'Today' | 'Tomorrow' | 'Upcoming' | 'Ended' | 'Time unavailable';
  tone: 'live' | 'soon' | 'neutral';
};

/** Do not infer availability from time: registration_open is a separate server field. */
export function activityTimeBadge(
  activity: { start_at: string; end_at: string },
  now = Date.now(),
): CardTimeBadge {
  const starts = Date.parse(activity.start_at);
  const ends = Date.parse(activity.end_at);
  if (!Number.isFinite(now) || !Number.isFinite(starts) ||
      !Number.isFinite(ends) || starts >= ends) {
    return { label: 'Time unavailable', tone: 'neutral' };
  }
  if (ends <= now) return { label: 'Ended', tone: 'neutral' };
  if (starts <= now) return { label: 'Happening now', tone: 'live' };
  if (starts - now <= 60 * 60 * 1000) {
    return { label: 'Starting soon', tone: 'soon' };
  }
  // Device-local calendar boundaries, including DST. No assumption about
  // Seoul or the organizer's timezone; event instants are ISO timestamps.
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today.getTime());
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfterTomorrow = new Date(tomorrow.getTime());
  dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
  if (starts < tomorrow.getTime()) return { label: 'Today', tone: 'soon' };
  if (starts < dayAfterTomorrow.getTime()) return { label: 'Tomorrow', tone: 'neutral' };
  return { label: 'Upcoming', tone: 'neutral' };
}
