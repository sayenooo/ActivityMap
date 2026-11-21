/**
 * Client-only hint for a server-authorized group chat.
 *
 * Mirrors the existing PostgreSQL private.chat_readable() closing instant:
 *  - CANCELLED -> cancelled_at + 20 hours
 *  - ACTIVE / COMPLETED -> scheduled end_at + 20 hours
 *
 * Neither this hint nor a saved event gives membership. Chat-access RLS/RPC
 * remains the source of truth. Missing cancellation timestamps fail closed.
 */
export type ChatWindowActivity119 = {
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  start_at: string;
  end_at: string;
  cancelled_at?: string | null;
};

const CHAT_GRACE_MS119 = 20 * 60 * 60 * 1000;

export function chatClosesAt119(activity: ChatWindowActivity119 | null | undefined): number | null {
  if (!activity || !['ACTIVE', 'COMPLETED', 'CANCELLED'].includes(activity.status))
    return null;
  const starts = Date.parse(activity.start_at);
  const ends = Date.parse(activity.end_at);
  if (!Number.isFinite(starts) || !Number.isFinite(ends) || ends <= starts)
    return null;
  const cutoff = activity.status === 'CANCELLED'
    ? (typeof activity.cancelled_at === 'string' ? Date.parse(activity.cancelled_at) : NaN)
    : ends;
  if (!Number.isFinite(cutoff)) return null;
  const closes = cutoff + CHAT_GRACE_MS119;
  return Number.isFinite(closes) ? closes : null;
}

export function chatWindowOpen119(
  activity: ChatWindowActivity119 | null | undefined,
  now = Date.now(),
): boolean {
  if (!Number.isFinite(now)) return false;
  const closes = chatClosesAt119(activity);
  return closes !== null && now < closes;
}
