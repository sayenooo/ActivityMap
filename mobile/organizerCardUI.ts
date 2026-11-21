/** Organizer Cards v31.0: truthful, concise state labels for the event list. */
export type OrganizerCardActivity = {
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  start_at: string;
  end_at: string;
};

export type OrganizerCardState = 'upcoming' | 'ongoing' | 'ended' | 'completed' | 'cancelled' | 'unavailable';

/** Never show a stale ACTIVE event as Upcoming after its end time. */
export function organizerCardState(
  activity: OrganizerCardActivity,
  now = Date.now(),
): { label: string; kind: OrganizerCardState } {
  if (activity.status === 'CANCELLED') return { label: 'Cancelled', kind: 'cancelled' };
  if (activity.status === 'COMPLETED') return { label: 'Completed', kind: 'completed' };
  const start = Date.parse(activity.start_at);
  const end = Date.parse(activity.end_at);
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(now) || end <= start) {
    return { label: 'Date unavailable', kind: 'unavailable' };
  }
  if (end <= now) return { label: 'Ended', kind: 'ended' };
  if (start <= now) return { label: 'Happening now', kind: 'ongoing' };
  return { label: 'Upcoming', kind: 'upcoming' };
}

/** The inbox is the authority for real unread counts; never invent one. */
export function organizerUnreadLabel(rawCount: number | null | undefined): string | null {
  if (typeof rawCount !== 'number' || !Number.isFinite(rawCount) || rawCount <= 0) return null;
  const count = Math.floor(rawCount);
  return count > 99 ? '99+ new' : count > 0 ? `${count} new` : null;
}
