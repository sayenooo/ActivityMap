import { isFriendEntry } from './friends.ts';

/** Social Requests v38.0 — use only the authenticated /me/friends response. */
export function incomingFriendRequestCount(response: unknown): number | null {
  if (!Array.isArray(response)) return null;
  const seen = new Set<string>();
  for (const item of response) {
    if (!isFriendEntry(item)) return null;
    if (item.status === 'incoming') seen.add(item.user_id);
  }
  return seen.size;
}

/** Null means unknown, not zero; never render a badge on a failed fetch. */
export function friendRequestBadge(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}
