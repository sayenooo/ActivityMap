import type { FriendEntry } from './friends.ts';

/** Social Connections v37.0 — local-only filtering of the authenticated friend graph. */
export type ConnectionView = 'all' | 'requests' | 'friends';

function searchTerm(value: string): string {
  return value.trim().toLocaleLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}

export function filterFriendConnections(
  entries: readonly FriendEntry[],
  query: string,
  view: ConnectionView,
): FriendEntry[] {
  const needle = searchTerm(query);
  if (needle.length > 80) return [];
  const terms = needle.split(' ').filter(Boolean);
  return entries.filter(entry => {
    if (view === 'friends' && entry.status !== 'friends') return false;
    if (view === 'requests' && entry.status !== 'incoming' && entry.status !== 'outgoing') return false;
    const name = searchTerm(entry.display_name);
    return terms.every(term => name.includes(term));
  });
}

export function connectionCounts(entries: readonly FriendEntry[]): {
  friends: number; incoming: number; outgoing: number; requests: number;
} {
  const friends = entries.filter(entry => entry.status === 'friends').length;
  const incoming = entries.filter(entry => entry.status === 'incoming').length;
  const outgoing = entries.filter(entry => entry.status === 'outgoing').length;
  return { friends, incoming, outgoing, requests: incoming + outgoing };
}
