/** Client-side search of the messages already loaded by ChatScreen.
 * Nothing is sent to a search service, indexed on disk or stored in logs.
 * The backend currently returns at most the latest 100 chat messages.
 */
export type SearchableMessage = { id: string; content: string; sender_name?: string | null };

export type HighlightSegment = { text: string; match: boolean };

export function normalizedSearch(value: string): string {
  return value.trim().toLocaleLowerCase().slice(0, 100);
}

export function findMessageMatches<T extends SearchableMessage>(
  messages: T[], search: string,
): T[] {
  const needle = normalizedSearch(search);
  if (!needle) return [];
  return messages.filter(message => message.content.toLocaleLowerCase().includes(needle));
}

export function highlightSegments(content: string, search: string): HighlightSegment[] {
  const needle = normalizedSearch(search);
  if (!needle) return [{ text: content, match: false }];
  const lower = content.toLocaleLowerCase();
  const result: HighlightSegment[] = [];
  let from = 0;
  let at = lower.indexOf(needle, from);
  while (at >= 0) {
    if (at > from) result.push({ text: content.slice(from, at), match: false });
    result.push({ text: content.slice(at, at + needle.length), match: true });
    from = at + needle.length;
    at = lower.indexOf(needle, from);
  }
  if (from < content.length) result.push({ text: content.slice(from), match: false });
  return result.length ? result : [{ text: content, match: false }];
}

export function navigateMatchIndex(current: number, count: number, direction: -1 | 1): number {
  if (count <= 0) return -1;
  const start = current >= 0 && current < count ? current : count - 1;
  return (start + direction + count) % count;
}
