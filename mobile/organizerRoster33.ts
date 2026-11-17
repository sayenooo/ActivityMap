import { filterOrganizerAttendance } from './organizerAttendance.ts';
import type { AttendanceView, OrganizerAttendee } from './organizerAttendance.ts';

/** Organizer Roster v33.0. Search only the private roster already authorized for this event. */
export type RosterSearchResult<T extends OrganizerAttendee> = {
  matches: T[];
  totalInView: number;
};

/** Matches a visible 8-character ID prefix or an exact/pasted longer prefix. */
export function searchOrganizerRoster<T extends OrganizerAttendee>(
  attendees: readonly T[],
  view: AttendanceView,
  query: string,
): RosterSearchResult<T> {
  const scoped = filterOrganizerAttendance(attendees, view);
  const prefix = query.trim().toLowerCase();
  // The only available identifier in the attendance response is user_id.
  // Do not infer names, query unrelated profiles or fetch extra PII.
  if (prefix.length > 36) return { matches: [], totalInView: scoped.length };
  const matches = prefix
    ? scoped.filter(person => person.user_id.toLowerCase().startsWith(prefix))
    : scoped;
  return { matches, totalInView: scoped.length };
}

export function rosterPage<T>(
  matches: readonly T[], limit: number,
): T[] {
  const count = Number.isSafeInteger(limit) ? Math.max(0, Math.min(limit, 1000)) : 0;
  return matches.slice(0, count);
}
