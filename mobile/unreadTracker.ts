/** Device-local read markers for the campus pilot.
 * No message text or authentication tokens are stored here. This is intentionally
 * device-specific; cross-device read receipts will need a server-backed design.
 */
export type IncomingChatEvent = { id: string; activity_id: string; sent_at: string };
export type ReadMarkers = { baseline: string; reads: Record<string, string> };
type Store = {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
};

const keyFor = (userId: string) => {
  if (!/^[a-f0-9-]{36}$/i.test(userId)) throw new Error('Invalid account id');
  return 'activitymap.read.v1.' + userId;
};
const goodDate = (value: unknown): value is string => typeof value === 'string' &&
  Number.isFinite(Date.parse(value)) && value.length <= 40;
const empty = (now = new Date().toISOString()): ReadMarkers => ({ baseline: now, reads: {} });

function parse(raw: string | null): ReadMarkers | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('baseline' in value) ||
        !goodDate(value.baseline) || !('reads' in value) || !value.reads ||
        typeof value.reads !== 'object' || Array.isArray(value.reads)) return null;
    const entries = Object.entries(value.reads)
      .filter(([id, date]) => /^[a-f0-9-]{36}$/i.test(id) && goodDate(date));
    return { baseline: value.baseline, reads: Object.fromEntries(entries.slice(-60)) };
  } catch {
    return null;
  }
}

export function unreadByActivity(rows: IncomingChatEvent[], state: ReadMarkers | null): Record<string, number> {
  if (!state) return {};
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const seen = state.reads[row.activity_id] || state.baseline;
    if (goodDate(row.sent_at) && Date.parse(row.sent_at) > Date.parse(seen)) {
      counts[row.activity_id] = (counts[row.activity_id] ?? 0) + 1;
    }
  }
  return counts;
}

export function unreadCount(counts: Record<string, number>): number {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

export class ReadTracker {
  private pending: Promise<unknown> = Promise.resolve();
  constructor(privateStore: Store) { this.storage = privateStore; }
  private readonly storage: Store;

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const job = this.pending.then(fn, fn);
    this.pending = job.then(() => {}, () => {});
    return job;
  }

  async load(userId: string): Promise<ReadMarkers> {
    return this.enqueue(async () => {
      const key = keyFor(userId);
      const previous = parse(await this.storage.getItemAsync(key));
      if (previous) return previous;
      // Older messages predate this feature; don't present all history as
      // hundreds of unread messages on first installation.
      const initial = empty();
      await this.storage.setItemAsync(key, JSON.stringify(initial));
      return initial;
    });
  }

  async markRead(userId: string, activityId: string, sentAt: string): Promise<ReadMarkers> {
    return this.enqueue(async () => {
      const key = keyFor(userId);
      if (!/^[a-f0-9-]{36}$/i.test(activityId) || !goodDate(sentAt)) {
        throw new Error('Invalid message marker');
      }
      const state = parse(await this.storage.getItemAsync(key)) ?? empty();
      const prev = state.reads[activityId] || state.baseline;
      if (Date.parse(sentAt) <= Date.parse(prev)) return state;
      const next = { ...state.reads, [activityId]: sentAt };
      const newest = Object.entries(next).sort((a, b) => Date.parse(b[1]) - Date.parse(a[1])).slice(0, 60);
      const updated = { ...state, reads: Object.fromEntries(newest) };
      await this.storage.setItemAsync(key, JSON.stringify(updated));
      return updated;
    });
  }
}
