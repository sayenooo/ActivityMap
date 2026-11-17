/** Organizer Hub v36.0: local-only summary from authenticated /me/organized rows. */
export type OrganizerHubActivity = {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  start_at: string;
  end_at: string;
};
export type OrganizerHubSummary<T extends OrganizerHubActivity> = {
  ongoing: number;
  upcoming: number;
  history: number;
  nextEvent: T | null;
};
const CHAT_GRACE_MS = 20 * 60 * 60 * 1000;

function validEventTimes(event: OrganizerHubActivity): { start: number; end: number } | null {
  const start = Date.parse(event.start_at);
  const end = Date.parse(event.end_at);
  return Number.isFinite(start) && Number.isFinite(end) && end > start
    ? { start, end } : null;
}

/** Timed UI hint only; the existing chat-access API still decides authorization. */
export function canOpenOrganizerChat(event: OrganizerHubActivity, now = Date.now()): boolean {
  if (!Number.isFinite(now)) return false;
  const schedule = validEventTimes(event);
  return !!schedule && schedule.end + CHAT_GRACE_MS > now;
}

/** Counts exclude malformed schedules and never imply a participant count. */
export function summarizeOrganizerHub<T extends OrganizerHubActivity>(
  events: readonly T[], now = Date.now(),
): OrganizerHubSummary<T> {
  const summary: OrganizerHubSummary<T> = {
    ongoing: 0, upcoming: 0, history: 0, nextEvent: null,
  };
  if (!Number.isFinite(now)) return summary;
  let bestStart = Number.POSITIVE_INFINITY;
  let bestIsOngoing = false;
  for (const event of events) {
    const schedule = validEventTimes(event);
    if (!schedule) continue;
    if (event.status !== 'ACTIVE' || schedule.end <= now) {
      summary.history += 1;
      continue;
    }
    const ongoing = schedule.start <= now;
    if (ongoing) summary.ongoing += 1;
    else summary.upcoming += 1;
    // An event already in progress comes before the next future event.
    if (!summary.nextEvent || (ongoing && !bestIsOngoing) ||
        (ongoing === bestIsOngoing && (
          schedule.start < bestStart ||
          (schedule.start === bestStart && event.id.localeCompare(summary.nextEvent.id) < 0)
        ))) {
      summary.nextEvent = event;
      bestStart = schedule.start;
      bestIsOngoing = ongoing;
    }
  }
  return summary;
}
