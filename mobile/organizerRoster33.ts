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
  namesById: Readonly<Record<string, string>> = {},
): RosterSearchResult<T> {
  const scoped = filterOrganizerAttendance(attendees, view);
  const prefix = query.trim().toLowerCase();
  // An optional name exists only after matching a separate chat-authorized
  // directory row to this roster; ordinary use remains ID-prefix search.
  if (prefix.length > 80) return { matches: [], totalInView: scoped.length };
  const terms = prefix.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean);
  const matches = terms.length
    ? scoped.filter(person => {
        const id = person.user_id.toLowerCase();
        const name = namesById[id]?.toLowerCase().normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '') ?? '';
        return id.startsWith(prefix) || terms.every(term => name.includes(term));
      })
    : scoped;
  return { matches, totalInView: scoped.length };
}

export function rosterPage<T>(
  matches: readonly T[], limit: number,
): T[] {
  const count = Number.isSafeInteger(limit) ? Math.max(0, limit) : 0;
  return matches.slice(0, count);
}
