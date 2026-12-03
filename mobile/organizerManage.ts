/** Compact Manage v32.0: pure event check-in eligibility for organizer UI. */
export type ManagedCheckInEvent = {
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  attendance_enabled: boolean;
  start_at: string;
  end_at: string;
  check_in_opens_at?: string | null;
  check_in_closes_at?: string | null;
  check_in_mode?: 'STANDARD' | 'TEST';
};

/**
 * Mirrors the server: the organizer's window is the only time limit; it may outlast end_at.
 * A TEST ("user check") event has no window at all while it stays ACTIVE.
 */
export function organizerCheckInOpen(
  activity: ManagedCheckInEvent | null | undefined,
  now: number,
): boolean {
  if (!activity || activity.status !== 'ACTIVE' || !activity.attendance_enabled ||
      !Number.isFinite(now)) return false;
  if (activity.check_in_mode === 'TEST') return true;
  const start = Date.parse(activity.start_at);
  const end = Date.parse(activity.end_at);
  const opens = Date.parse(activity.check_in_opens_at ?? '');
  const closes = Date.parse(activity.check_in_closes_at ?? '');
  if (![start, end, opens, closes].every(Number.isFinite) ||
      end <= start || closes <= opens) return false;
  return now >= opens && now < closes;
}
