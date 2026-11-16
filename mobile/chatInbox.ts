/**
 * Chat inbox discovery is built from the current account's joined and
 * organized activities. It contains NO credentials or message text.
 * Both source lists come from authenticated server endpoints.
 */
export type InboxActivity = {
  id: string; title: string; start_at: string; end_at: string;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
};
export type InboxParticipation = { activity_id: string; left_at: string | null; activity?: InboxActivity | null };
export type InboxMessageEvent = { id: string; activity_id: string; sent_at: string };
export type InboxRow = {
  activity: InboxActivity;
  role: 'Organizer' | 'Joined';
  unread: number;
  lastIncomingAt: string | null;
};

export function buildChatInbox(
  joined: InboxParticipation[],
  organized: InboxActivity[],
  incoming: InboxMessageEvent[],
  unread: Record<string, number>,
  now = Date.now(),
): InboxRow[] {
  const chats = new Map<string, InboxRow>();
  const open = (activity: InboxActivity) => {
    const closes = Date.parse(activity.end_at) + 20 * 60 * 60 * 1000;
    return Number.isFinite(closes) && closes > now;
  };
  for (const participation of joined) {
    const activity = participation.activity;
    if (participation.left_at !== null || !activity || !open(activity)) continue;
    chats.set(activity.id, { activity, role: 'Joined', unread: Math.max(0, unread[activity.id] || 0),
      lastIncomingAt: null });
  }
  // An organizer might also appear in participations. Never show two
  // copies of the same event, and prefer the verified organizer role.
  for (const activity of organized) {
    if (!open(activity)) continue;
    chats.set(activity.id, { activity, role: 'Organizer', unread: Math.max(0, unread[activity.id] || 0),
      lastIncomingAt: null });
  }
  for (const message of incoming) {
    const row = chats.get(message.activity_id);
    if (!row || !Number.isFinite(Date.parse(message.sent_at))) continue;
    if (!row.lastIncomingAt || Date.parse(message.sent_at) > Date.parse(row.lastIncomingAt)) {
      row.lastIncomingAt = message.sent_at;
    }
  }
  return [...chats.values()].sort((a, b) => {
    // New messages first, then recent incoming activity; remaining chats by start.
    if ((a.unread > 0) !== (b.unread > 0)) return a.unread > 0 ? -1 : 1;
    const lastA = a.lastIncomingAt ? Date.parse(a.lastIncomingAt) : 0;
    const lastB = b.lastIncomingAt ? Date.parse(b.lastIncomingAt) : 0;
    if (lastA !== lastB) return lastB - lastA;
    return Date.parse(a.activity.start_at) - Date.parse(b.activity.start_at);
  });
}

export function filterChatInbox(rows: InboxRow[], search: string, unreadOnly: boolean): InboxRow[] {
  const needle = search.trim().toLocaleLowerCase();
  return rows.filter(row => (!unreadOnly || row.unread > 0) &&
    (!needle || row.activity.title.toLocaleLowerCase().includes(needle)));
}
