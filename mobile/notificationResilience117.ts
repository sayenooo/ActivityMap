import type { IncomingChatEvent } from './unreadTracker';

// An outage should not generate another failed request every 15 seconds
// on every phone. Successful recovery restores the normal foreground pace.
export function nextNotificationPollDelay117(consecutiveFailures: number): number {
  if (!Number.isSafeInteger(consecutiveFailures) || consecutiveFailures < 0)
    return 15_000;
  return Math.min(120_000, 15_000 * (2 ** Math.min(3, consecutiveFailures)));
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function verifiedIncomingNotifications117(payload: unknown): IncomingChatEvent[] {
  // A malformed response must not clear a known unread badge. No new
  // permissions, messages, network calls or inferred unread counts.
  if (!Array.isArray(payload) || payload.length > 500)
    throw new Error('Invalid notification feed.');
  const seen = new Set<string>();
  const verified: IncomingChatEvent[] = [];
  for (const row of payload) {
    if (!row || typeof row !== 'object' || Array.isArray(row))
      throw new Error('Invalid notification record.');
    const item = row as Record<string, unknown>;
    if (typeof item.id !== 'string' || !uuid.test(item.id) ||
        typeof item.activity_id !== 'string' || !uuid.test(item.activity_id) ||
        typeof item.sent_at !== 'string' || item.sent_at.length > 40 ||
        !Number.isFinite(Date.parse(item.sent_at)) || seen.has(item.id)) {
      throw new Error('Invalid notification record.');
    }
    seen.add(item.id);
    verified.push({ id: item.id, activity_id: item.activity_id, sent_at: item.sent_at });
  }
  return verified;
}
