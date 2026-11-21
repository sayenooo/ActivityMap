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

/**
 * v144: JavaScript lowercasing can expand a code point (İ -> i + dot).
 * Therefore indexes into lowercased text aren't necessarily indexes into
 * the original message. This maps every folded UTF-16 unit back to a whole
 * original code point, leaving the displayed characters unchanged.
 *
 * Use the full-string lowercase result for context-sensitive casing (e.g.
 * Greek final sigma), while mapping offsets by code-point lowercase lengths.
 * In the very rare event those lengths differ, fail closed on highlighting
 * rather than risk applying a match to the wrong part of a message.
 */
function highlightOffsets144(content: string): {
  lower: string; starts: number[]; ends: number[];
} | null {
  const lower = content.toLocaleLowerCase();
  const starts: number[] = [];
  const ends: number[] = [];
  let originalOffset = 0;
  for (const point of content) {
    const originalEnd = originalOffset + point.length;
    const foldedLength = point.toLocaleLowerCase().length;
    for (let unit = 0; unit < foldedLength; unit++) {
      starts.push(originalOffset);
      ends.push(originalEnd);
    }
    originalOffset = originalEnd;
  }
  return starts.length === lower.length ? {lower, starts, ends} : null;
}

export function highlightSegments(content: string, search: string): HighlightSegment[] {
  const needle = normalizedSearch(search);
  if (!needle) return [{ text: content, match: false }];
  const offsetMap = highlightOffsets144(content);
  if (!offsetMap) return [{ text: content, match: false }];
  const {lower, starts, ends} = offsetMap;
  const result: HighlightSegment[] = [];
  let cursor = 0;
  let from = 0;
  let at = lower.indexOf(needle, from);
  while (at >= 0) {
    const originalStart = starts[at];
    const originalEnd = ends[at + needle.length - 1];
    // Different lowercase units can represent the same original character.
    // Never highlight or output that character twice.
    if (originalStart >= cursor && originalEnd !== undefined) {
      if (originalStart > cursor)
        result.push({ text: content.slice(cursor, originalStart), match: false });
      result.push({ text: content.slice(originalStart, originalEnd), match: true });
      cursor = originalEnd;
    }
    from = at + Math.max(needle.length, 1);
    at = lower.indexOf(needle, from);
  }
  if (cursor < content.length) result.push({ text: content.slice(cursor), match: false });
  return result.length ? result : [{ text: content, match: false }];
}

export function navigateMatchIndex(current: number, count: number, direction: -1 | 1): number {
  if (count <= 0) return -1;
  const start = current >= 0 && current < count ? current : count - 1;
  return (start + direction + count) % count;
}
