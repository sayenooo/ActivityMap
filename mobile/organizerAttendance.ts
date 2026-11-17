/** Organizer Dashboard v28.0: local-only summary of an authorized attendance response. */
export type OrganizerAttendee = {
  user_id: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
};

export type AttendanceView = 'active' | 'awaiting' | 'checked_in' | 'left' | 'all';

export type AttendanceSummary = {
  active: number;
  awaiting: number;
  checkedIn: number;
  left: number;
  total: number;
};

/** A checked-in participant who later leaves is not counted as active. */
export function summarizeOrganizerAttendance<T extends OrganizerAttendee>(
  attendees: readonly T[],
): AttendanceSummary {
  const summary: AttendanceSummary = { active: 0, awaiting: 0, checkedIn: 0, left: 0, total: attendees.length };
  for (const person of attendees) {
    if (person.left_at !== null) {
      summary.left += 1;
    } else {
      summary.active += 1;
      if (person.attendance_status === 'CHECKED_IN') summary.checkedIn += 1;
      else if (person.attendance_status === 'JOINED') summary.awaiting += 1;
    }
  }
  return summary;
}

/** Never mutate backend data; filters affect the display, not check-in access. */
export function filterOrganizerAttendance<T extends OrganizerAttendee>(
  attendees: readonly T[], view: AttendanceView,
): T[] {
  if (view === 'all') return [...attendees];
  return attendees.filter(person => {
    if (view === 'left') return person.left_at !== null;
    if (person.left_at !== null) return false;
    if (view === 'active') return true;
    if (view === 'awaiting') return person.attendance_status === 'JOINED';
    return person.attendance_status === 'CHECKED_IN';
  });
}
