/** ActivityMap stations: pure helpers for the organizer Stations tab (no React). */
export type StationMode = 'EVENT' | 'ENROLLMENT';

/** The live event linked to a station. A station carries one event at a time. */
export type StationEvent = {
  id: string;
  title: string;
  check_in_mode: 'STANDARD' | 'TEST';
  organizer_is_me?: boolean;
  mine?: boolean;
};

export type AdminStation = {
  id: string;
  label: string;
  mode: StationMode;
  enrollment_until: string | null;
  activity_id: string | null;
  activity_title: string | null;
  activity: StationEvent | null;
  last_scan: { card_uid: string; scanned_at: string; already_linked: boolean } | null;
};

export type AdminStationsPayload = {
  server_now: string;
  stations: AdminStation[];
};

const CARD_UID_PATTERN = /^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/;
const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,29}$/;

/** Manual input: spaces, ':' and '-' are dropped, then the UID must be 8, 14 or 20 hex characters. */
export function normalizeCardUid(input: string): string | null {
  const uid = input.replace(/[\s:-]/g, '').toUpperCase();
  return CARD_UID_PATTERN.test(uid) ? uid : null;
}

/** Same rule as the server: trimmed, lower case, 3 to 30 characters starting with a letter. */
export function normalizeUsername(input: string): string | null {
  const username = input.trim().toLowerCase();
  return USERNAME_PATTERN.test(username) ? username : null;
}

/**
 * Seconds left in enrollment mode, counted on the server clock.
 * server_now was read at fetchedAt (phone clock); the phone clock may be off, so the
 * offset is applied from the time elapsed since the fetch, not from the phone's own time.
 */
export function enrollmentSecondsLeft(
  station: AdminStation,
  serverNow: string,
  fetchedAt: number,
  now: number,
): number {
  if (station.mode !== 'ENROLLMENT' || !station.enrollment_until) return 0;
  const until = Date.parse(station.enrollment_until);
  const serverAtFetch = Date.parse(serverNow);
  if (!Number.isFinite(until) || !Number.isFinite(serverAtFetch)
      || !Number.isFinite(fetchedAt) || !Number.isFinite(now)) return 0;
  const estimatedServerNow = serverAtFetch + (now - fetchedAt);
  return Math.max(0, Math.floor((until - estimatedServerNow) / 1000));
}

/** 845 -> "14:05". */
export function formatCountdown(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Poll the station list every few seconds only while an enrollment is running and the app is visible. */
export function shouldPollStations(stations: AdminStation[], isForeground: boolean): boolean {
  return isForeground && stations.some(station => station.mode === 'ENROLLMENT');
}

/** One-line summary of the single event a station carries. */
export function stationEventLabel(activity: StationEvent | null): string {
  return activity ? `Event: ${activity.title}` : 'No event assigned';
}

/** Confirmation text when assigning would take the station away from another event; null when no confirmation is needed. */
export function moveStationPrompt(
  stationLabel: string,
  current: StationEvent | null,
  targetId: string,
  targetTitle: string,
): string | null {
  if (!current || current.id === targetId) return null;
  return `${stationLabel} is used by "${current.title}". Move it to "${targetTitle}"?`;
}

/** User-facing text for a failed DELETE /stations/{id}/assignment/{activity}. */
export function unassignErrorMessage(status: number): string {
  switch (status) {
    case 403:
      return 'Only the event organizer or the station manager can remove it.';
    case 404:
      return 'This event is no longer on the station.';
    default:
      return 'Could not remove the event. Try again.';
  }
}

/** User-facing text for a failed POST /admin/cards. */
export function enrollErrorMessage(status: number): string {
  switch (status) {
    case 403:
      return 'Administrator access required.';
    case 404:
      return 'No account with this username.';
    case 409:
      return 'This card is already linked to an account.';
    case 422:
      return 'Invalid card ID (8, 14 or 20 hex characters).';
    default:
      return 'Could not link the card. Try again.';
  }
}
