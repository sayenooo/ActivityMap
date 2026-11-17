/** Minimal friends state returned exclusively by authenticated API. */
export type FriendStatus = 'none' | 'outgoing' | 'incoming' | 'friends' | 'blocked';
export type FriendAction = 'send' | 'accept' | 'decline' | 'cancel' | 'remove';
export type Friendship = { status: FriendStatus };
export type FriendEntry = {
  user_id: string;
  display_name: string;
  status: Exclude<FriendStatus, 'none' | 'blocked'>;
  updated_at: string;
};

export function isFriendStatus(status: unknown): status is FriendStatus {
  return status === 'none' || status === 'outgoing' ||
    status === 'incoming' || status === 'friends' || status === 'blocked';
}

/** Validate API rows at runtime before displaying names or actions. */
export function isFriendEntry(value: unknown): value is FriendEntry {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.user_id === 'string' && row.user_id.length > 0
    && typeof row.display_name === 'string'
    && typeof row.updated_at === 'string'
    && (row.status === 'friends' || row.status === 'incoming' || row.status === 'outgoing');
}

export function friendStatusCopy(status: FriendStatus): string {
  switch (status) {
    case 'friends': return 'You are friends';
    case 'blocked': return 'You blocked this member. Private messages and friend requests are disabled.';
    case 'outgoing': return 'Friend request sent';
    case 'incoming': return 'This member sent you a friend request';
    default: return 'You can send this member a friend request';
  }
}

export function friendActions(status: FriendStatus): FriendAction[] {
  if (status === 'blocked') return [];
  if (status === 'incoming') return ['accept', 'decline'];
  if (status === 'outgoing') return ['cancel'];
  if (status === 'friends') return ['remove'];
  return ['send'];
}

export function friendActionLabel(action: FriendAction): string {
  switch (action) {
    case 'send': return '+ Add friend';
    case 'accept': return 'Accept';
    case 'decline': return 'Decline';
    case 'cancel': return 'Cancel request';
    case 'remove': return 'Remove friend';
  }
}

export function friendGroups(rows: FriendEntry[]) {
  return {
    friends: rows.filter(row => row.status === 'friends'),
    incoming: rows.filter(row => row.status === 'incoming'),
    outgoing: rows.filter(row => row.status === 'outgoing'),
  };
}
