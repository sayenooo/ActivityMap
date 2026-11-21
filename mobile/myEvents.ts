import {chatWindowOpen119} from './chatWindow119.ts';

/** Participant-owned My Events view. Only render memberships supplied by /me/activities. */
export type MyEventActivity = {
  id: string;
  title: string;
  category: string;
  location_name: string;
  start_at: string;
  end_at: string;
  cancelled_at?: string | null;
  /** Coordinates are supplied only when the API returns a real event pin. */
  latitude?: number | null;
  longitude?: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  /** Actual public registration flag when supplied by the server. Never guess it. */
  registration_open?: boolean;
  attendance_enabled: boolean;
};
export type MyEventParticipation = {
  activity_id: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  checked_in_at: string | null;
  check_in_method: 'RFID' | 'MANUAL' | null;
  activity?: MyEventActivity | null;
};
export type MyEventRow<T extends MyEventParticipation = MyEventParticipation> = T & { activity: MyEventActivity };
export type MyEventsFilter = 'upcoming' | 'today' | 'past';

/** My Events Search v43.0 — filter only the caller's already grouped memberships. */
function normalizeMyEventSearch(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.normalize('NFKD').replace(/\p{M}/gu, '')
    .toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Every word may match any visible public activity field, in any order. */
export function searchMyEvents<T extends MyEventParticipation>(
  rows: readonly MyEventRow<T>[],
  query: string,
): MyEventRow<T>[] {
  const terms = normalizeMyEventSearch(query.slice(0, 100)).split(' ').filter(Boolean);
  if (!terms.length) return rows.slice();
  return rows.filter(row => {
    const activity = row.activity;
    if (!activity) return false;
    const searchable = normalizeMyEventSearch([
      activity.title, activity.category, activity.location_name,
    ].filter(value => typeof value === 'string').join(' '));
    return terms.every(term => searchable.includes(term));
  });
}

/** Today Agenda v42.0: local-day intersection, not a hard-coded UTC/KST calendar. */
export function isMyEventToday(event: MyEventActivity, now = Date.now()): boolean {
  if (!Number.isFinite(now) || event.status !== 'ACTIVE') return false;
  const startsAt = Date.parse(event.start_at);
  const endsAt = Date.parse(event.end_at);
  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) ||
      endsAt <= startsAt || endsAt <= now) return false;
  const localStart = new Date(now);
  localStart.setHours(0, 0, 0, 0);
  const nextDay = new Date(localStart);
  nextDay.setDate(nextDay.getDate() + 1);
  // An ongoing activity that began yesterday is still part of today's agenda.
  return startsAt < nextDay.getTime() && endsAt > localStart.getTime();
}

export function groupMyEvents<T extends MyEventParticipation>(
  participations: T[], now = Date.now(),
): { upcoming: MyEventRow<T>[]; today: MyEventRow<T>[]; past: MyEventRow<T>[] } {
  const upcoming: MyEventRow<T>[] = [];
  const past: MyEventRow<T>[] = [];
  const seen = new Set<string>();
  for (const participation of participations) {
    const activity = participation.activity;
    if (!activity || participation.left_at !== null || seen.has(participation.activity_id)) continue;
    seen.add(participation.activity_id);
    const row = participation as MyEventRow<T>;
    const end = Date.parse(activity.end_at);
    if (activity.status === 'ACTIVE' && Number.isFinite(end) && end > now) upcoming.push(row);
    else past.push(row);
  }
  const getStart = (row: MyEventRow<T>) => {
    const start = Date.parse(row.activity.start_at);
    return Number.isFinite(start) ? start : Number.POSITIVE_INFINITY;
  };
  upcoming.sort((a, b) => getStart(a) - getStart(b) ||
    a.activity_id.localeCompare(b.activity_id));
  past.sort((a, b) => getStart(b) - getStart(a) ||
    a.activity_id.localeCompare(b.activity_id));
  // Today is a subset of authenticated upcoming memberships. It never
  // includes departed, expired, cancelled, or non-member activities.
  const today = upcoming.filter(row => isMyEventToday(row.activity, now));
  return { upcoming, today, past };
}

export function myEventStatus(event: MyEventActivity, now = Date.now()): string {
  if (event.status === 'CANCELLED') return 'Cancelled';
  if (event.status === 'COMPLETED') return 'Completed';
  const end = Date.parse(event.end_at);
  if (!Number.isFinite(end)) return 'Schedule unavailable';
  if (end <= now) return 'Ended';
  const start = Date.parse(event.start_at);
  return Number.isFinite(start) && start <= now ? 'Happening now' : 'Upcoming';
}

/** Time-window UI hint only. Actual access must still come from chat-access API. */
export function canOpenMyEventChat(row: MyEventParticipation, now = Date.now()): boolean {
  if (row.left_at !== null || !row.activity) return false;
  return chatWindowOpen119(row.activity, now);
}
