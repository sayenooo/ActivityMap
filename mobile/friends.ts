/** Minimal friends state returned exclusively by authenticated API. */
export type FriendStatus = 'none' | 'outgoing' | 'incoming' | 'friends';
export type FriendAction = 'send' | 'accept' | 'decline' | 'cancel' | 'remove';
export type Friendship = { status: FriendStatus };
export type FriendEntry = {
  user_id: string;
  display_name: string;
  status: Exclude<FriendStatus, 'none'>;
  updated_at: string;
};

export function isFriendStatus(status: unknown): status is FriendStatus {
  return status === 'none' || status === 'outgoing' ||
    status === 'incoming' || status === 'friends';
}

export function friendStatusCopy(status: FriendStatus): string {
  switch (status) {
    case 'friends': return 'You are friends';
    case 'outgoing': return 'Friend request sent';
    case 'incoming': return 'This member sent you a friend request';
    default: return 'You can send this member a friend request';
  }
}

export function friendActions(status: FriendStatus): FriendAction[] {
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
