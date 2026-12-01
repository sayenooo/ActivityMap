/**
 * Client-only hint for a server-authorized group chat.
 *
 * Proposal v300: ACTIVE events close at scheduled end; CANCELLED and
 * COMPLETED events are immediately unavailable. The matching SQL candidate
 * must be integrated before release. Server authorization remains mandatory.
 */
export type ChatWindowActivity119 = {
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  start_at: string;
  end_at: string;
  cancelled_at?: string | null;
};

export function chatClosesAt119(activity: ChatWindowActivity119 | null | undefined): number | null {
  if (!activity || activity.status !== 'ACTIVE')
    return null;
  const starts = Date.parse(activity.start_at);
  const ends = Date.parse(activity.end_at);
  if (!Number.isFinite(starts) || !Number.isFinite(ends) || ends <= starts)
    return null;
  return ends;
}

export function chatWindowOpen119(
  activity: ChatWindowActivity119 | null | undefined,
  now = Date.now(),
): boolean {
  if (!Number.isFinite(now)) return false;
  const closes = chatClosesAt119(activity);
  return closes !== null && now < closes;
}
