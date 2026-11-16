/** Account dashboard figures from the current user's server-authorized participations. */
export type ProfileActivity = {
  id: string; title: string; start_at: string; end_at: string;
  location_name: string; status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};
export type ProfileParticipation = {
  activity_id: string;
  left_at: string | null;
  attendance_status: 'JOINED' | 'CHECKED_IN';
  activity?: ProfileActivity | null;
};
export type ProfileSummary = {
  joined: number;
  checkedIn: number;
  upcoming: number;
  nextEvent: ProfileActivity | null;
};

/** Exclude invalid/unavailable activity records from future-event claims. */
export function profileActivitySummary(
  participations: ProfileParticipation[], now = Date.now(),
): ProfileSummary {
  let joined = 0;
  let checkedIn = 0;
  const upcoming: ProfileActivity[] = [];
  const seen = new Set<string>();
  for (const row of participations) {
    if (row.left_at !== null || !row.activity_id || seen.has(row.activity_id)) continue;
    seen.add(row.activity_id);
    joined += 1;
    if (row.attendance_status === 'CHECKED_IN') checkedIn += 1;
    const event = row.activity;
    if (!event || event.status !== 'ACTIVE') continue;
    const start = Date.parse(event.start_at);
    const end = Date.parse(event.end_at);
    if (Number.isFinite(start) && Number.isFinite(end) && start < end && end > now) {
      upcoming.push(event);
    }
  }
  upcoming.sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at) ||
    a.id.localeCompare(b.id));
  return { joined, checkedIn, upcoming: upcoming.length, nextEvent: upcoming[0] ?? null };
}

/** An initials avatar is derived from public display fields, never from an uploaded photo. */
export function profileInitial(value: string | null | undefined, email: string): string {
  const source = value?.trim() || email.trim();
  return Array.from(source)[0]?.toLocaleUpperCase() || '?';
}
