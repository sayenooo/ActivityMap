/** Pure activity-detail rules shared by the panel and Node 22 tests. */
export type ActivityDetailData = {
  id: string;
  organizer_id?: string;
  title: string;
  description: string;
  category: string;
  location_name: string;
  latitude: number;
  longitude: number;
  start_at: string;
  end_at: string;
  capacity: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  registration_open: boolean;
  attendance_enabled: boolean;
};

export type ParticipationDetailData = {
  activity_id: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null;
  check_in_method: 'RFID' | 'MANUAL' | null;
};

export function isJoinedToActivity(participation: ParticipationDetailData | null): boolean {
  return participation !== null && participation.left_at === null;
}

export function canJoinActivity(activity: ActivityDetailData, now: number): boolean {
  return activity.registration_open === true && canLeaveActivity(activity, now);
}

/** Proposal v300: voluntary Join and Leave close at the scheduled start.
 * A closed registration flag does not prevent an existing member from leaving. */
export function canLeaveActivity(activity: Pick<ActivityDetailData,'status'|'start_at'|'end_at'>, now: number): boolean {
  const start = Date.parse(activity.start_at);
  const end = Date.parse(activity.end_at);
  return activity.status === 'ACTIVE' && Number.isFinite(now) &&
    Number.isFinite(start) && Number.isFinite(end) && end > start && now < start;
}

export function activityAvailability(activity: ActivityDetailData, now: number): string {
  if (activity.status === 'CANCELLED') return 'Cancelled';
  if (activity.status === 'COMPLETED') return 'Completed';
  const end = Date.parse(activity.end_at);
  if (!Number.isFinite(now) || !Number.isFinite(end)) return 'Schedule unavailable';
  if (end <= now) return 'Ended';
  if (activity.status !== 'ACTIVE') return 'Registration unavailable';
  const start = Date.parse(activity.start_at);
  if (!Number.isFinite(start) || end <= start) return 'Schedule unavailable';
  if (now >= start) return 'Registration closed';
  if (activity.registration_open === true) return 'Registration open';
  if (activity.registration_open === false) return 'Registration closed';
  return 'Registration unavailable';
}

export function canShowChat(isMember: boolean, isOrganizer: boolean, chatExists: boolean) {
  return chatExists && (isMember || isOrganizer);
}
