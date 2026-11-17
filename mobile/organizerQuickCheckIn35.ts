import { organizerCheckInOpen } from './organizerManage.ts';
import type { ManagedCheckInEvent } from './organizerManage.ts';
import type { AttendanceSummary } from './organizerAttendance.ts';

/** Organizer Quick Check-in v35.0 — client hints never replace server authorization. */
export type ArrivalCandidate = {
  user_id: string;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  left_at: string | null;
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** No action for a departed/already checked-in person or a closed check-in window. */
export function canConfirmArrival(
  activity: ManagedCheckInEvent | null | undefined,
  person: ArrivalCandidate | null | undefined,
  now: number,
): boolean {
  return organizerCheckInOpen(activity, now) && !!person &&
    UUID_RE.test(person.user_id) && person.left_at === null &&
    person.attendance_status === 'JOINED';
}

/** Counts are registration states, NOT physical attendance verified by this UI. */
export function checkInProgress(
  summary: Pick<AttendanceSummary, 'checkedIn' | 'awaiting'>,
): { checkedIn: number; awaiting: number; total: number; percent: number } {
  const checkedIn = Number.isSafeInteger(summary.checkedIn) && summary.checkedIn >= 0
    ? summary.checkedIn : 0;
  const awaiting = Number.isSafeInteger(summary.awaiting) && summary.awaiting >= 0
    ? summary.awaiting : 0;
  const total = checkedIn + awaiting;
  const percent = total > 0 ? (checkedIn === total ? 100 : Math.min(99, Math.round(checkedIn / total * 100))) : 0;
  return { checkedIn, awaiting, total, percent };
}
