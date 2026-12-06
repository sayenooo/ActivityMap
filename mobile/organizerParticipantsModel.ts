/** ActivityMap organizer Participants tab: pure helpers for the scan queue and alerts (no React). */

export type ScanKind = 'UNKNOWN_CARD' | 'NOT_REGISTERED';

/** One row of GET /activities/{id}/scan-queue. */
export type ScanQueueRow = {
  id: string;
  kind: ScanKind;
  card_uid: string | null;
  user_id: string | null;
  username: string | null;
  station_label: string;
  first_scanned_at: string;
  last_scanned_at: string;
  scan_count: number;
};

/** One row of GET /me/scan-alerts. */
export type ScanAlert = {
  activity_id: string;
  title: string;
  pending: number;
  last_scanned_at: string;
};

/** Short label for a queue row. */
export function scanRowLabel(row: Pick<ScanQueueRow, 'kind'>): string {
  return row.kind === 'UNKNOWN_CARD' ? 'Card without account' : 'Not registered';
}

/** Alerts for events that are new, or whose last scan moved forward since the previous poll. */
export function newScanAlerts(prev: ScanAlert[], next: ScanAlert[]): ScanAlert[] {
  const before = new Map(prev.map(alert => [alert.activity_id, Date.parse(alert.last_scanned_at)]));
  return next.filter(alert => {
    if (!before.has(alert.activity_id)) return true;
    const previous = before.get(alert.activity_id) as number;
    const current = Date.parse(alert.last_scanned_at);
    return Number.isFinite(current) && (!Number.isFinite(previous) || current > previous);
  });
}

/** Number of scans to review for one event (0 when it has no alert). */
export function pendingCount(alerts: ScanAlert[], activityId: string): number {
  return alerts.find(alert => alert.activity_id === activityId)?.pending ?? 0;
}

/** Poll the queue only in the foreground, for a running event with attendance on and not in TEST mode. */
export function shouldPollScanQueue(
  isForeground: boolean,
  activity: { status: string; attendance_enabled: boolean; check_in_mode?: string },
): boolean {
  return isForeground
    && activity.status === 'ACTIVE'
    && activity.attendance_enabled === true
    && activity.check_in_mode !== 'TEST';
}

/**
 * User-facing text for a failed add-participant or card-link request.
 * `detail` is the server message (ApiHttpError.message); it refines the generic status text.
 */
export function scanActionErrorMessage(status: number, detail?: string): string {
  const text = (detail ?? '').toLowerCase();
  if (text.includes('event not eligible')) return 'This event is no longer open for check-in.';
  if (text.includes('station unavailable')) return 'This station is not yours: ask an admin to link this card.';
  switch (status) {
    case 403:
      return 'Only the organizer can do this.';
    case 404:
      return 'Scan expired or username not found.';
    case 409:
      return 'This card or this account is already linked, or the event is full.';
    case 422:
      return 'Check the username.';
    default:
      return 'Could not update. Try again.';
  }
}
