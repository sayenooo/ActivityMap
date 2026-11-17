import type { OrganizerAttendee } from './organizerAttendance.ts';

/**
 * Organizer Names v34.0 — use ONLY an event-scoped, server-authorized
 * /activities/{id}/members response. This is NOT a global user lookup.
 */
export type AuthorizedRosterMember = {
  user_id: string;
  display_name: string;
  role: 'Participant' | 'Organizer';
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Allow names solely for active members found in BOTH authorized responses.
 * Departed people, organizers and malformed/extra fields are never promoted
 * into the roster name map. All inaccessible names fall back to a short ID.
 */
export function authorizedRosterNames(
  attendance: readonly OrganizerAttendee[],
  directory: unknown,
): Record<string, string> {
  const names: Record<string, string> = Object.create(null);
  if (!Array.isArray(directory)) return names;
  const activeIds = new Set(attendance
    .filter(person => person.left_at === null && UUID_RE.test(person.user_id))
    .map(person => person.user_id.toLowerCase()));
  // The database RPC caps the directory at 100; enforce the same bound
  // without taking privacy-sensitive data from unexpected response extras.
  for (const member of directory.slice(0, 100)) {
    if (!member || typeof member !== 'object') continue;
    const row = member as Record<string, unknown>;
    const id = row.user_id;
    const name = row.display_name;
    if (typeof id !== 'string' || !UUID_RE.test(id) ||
        !activeIds.has(id.toLowerCase()) || row.role !== 'Participant' ||
        typeof name !== 'string') continue;
    const clean = name.trim();
    if (!clean || [...clean].length > 80 || /[\u0000-\u001f\u007f]/.test(clean)) continue;
    if (Object.prototype.hasOwnProperty.call(names, id.toLowerCase())) continue;
    names[id.toLowerCase()] = clean;
  }
  return names;
}

export function rosterDisplayName(
  userId: string, names: Readonly<Record<string, string>>,
): string | null {
  const value = names[userId.toLowerCase()];
  return typeof value === 'string' && value.trim() ? value : null;
}
