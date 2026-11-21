/** Compact Manage v32.0: pure event check-in eligibility for organizer UI. */
export type ManagedCheckInEvent = {
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  attendance_enabled: boolean;
  start_at: string;
  end_at: string;
  check_in_opens_at?: string | null;
  check_in_closes_at?: string | null;
};

/** Mirrors the server's -15/+30 min window, limited by configured bounds. */
export function organizerCheckInOpen(
  activity: ManagedCheckInEvent | null | undefined,
  now: number,
): boolean {
  if (!activity || activity.status !== 'ACTIVE' || !activity.attendance_enabled ||
      !Number.isFinite(now)) return false;
  const start = Date.parse(activity.start_at);
  const end = Date.parse(activity.end_at);
  const opens = Date.parse(activity.check_in_opens_at ?? '');
  const closes = Date.parse(activity.check_in_closes_at ?? '');
  if (![start, end, opens, closes].every(Number.isFinite) ||
      end <= start || closes <= opens) return false;
  return now >= opens && now < closes && now < end &&
    now >= start - 15 * 60 * 1000 && now < start + 30 * 60 * 1000;
}
