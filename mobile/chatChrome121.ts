/**
 * ActivityMap v121: compact messenger presentation helpers.
 * UI hints only: never determines permissions, read receipts or message delivery.
 */
export function chatAvatarInitials121(value: unknown): string {
  if (typeof value !== 'string') return 'AM';
  const name = value.normalize('NFKC').trim().replace(/^@/, '');
  const words = name.split(/\s+/u).filter(Boolean);
  const initials = words.slice(0, 2).map(word =>
    Array.from(word).find(letter => /[\p{L}\p{N}]/u.test(letter)) ?? ''
  ).join('').toLocaleUpperCase();
  if (!initials) return 'AM';
  if (words.length === 1) {
    return Array.from(words[0]).filter(letter => /[\p{L}\p{N}]/u.test(letter))
      .slice(0, 2).join('').toLocaleUpperCase() || 'AM';
  }
  return initials;
}

export type PinnedPreview121 = {
  content?: string | null;
  deleted_at?: string | null;
  media?: {kind?: 'photo' | 'video'; status?: 'visible' | 'pending' | 'removed'} | null;
};

/** Never show tombstoned or pending/private moderation text in the pinned strip. */
export function pinnedMessagePreview121(message: PinnedPreview121 | null | undefined): string {
  if (!message || message.deleted_at) return 'Message unavailable';
  if (message.media?.status === 'removed') return 'Attachment removed';
  if (message.media?.status === 'pending') return 'Attachment awaiting review';
  if (message.media?.kind === 'photo') return 'Photo attachment';
  if (message.media?.kind === 'video') return 'Video attachment';
  if (typeof message.content !== 'string') return 'Message';
  const normalized = message.content.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Message';
  const characters = Array.from(normalized);
  return characters.length > 100 ? characters.slice(0, 99).join('') + '…' : normalized;
}

/** Local date chip derived only from a verified message timestamp. */
export function chatDayLabel121(sentAt: unknown, now = Date.now()): string {
  if (typeof sentAt !== 'string' || !Number.isFinite(now)) return '';
  const sent = Date.parse(sentAt);
  if (!Number.isFinite(sent)) return '';
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sent >= today.getTime() && sent < tomorrow.getTime()) return 'Today';
  if (sent >= yesterday.getTime() && sent < today.getTime()) return 'Yesterday';
  return new Date(sent).toLocaleDateString(undefined, {
    month:'short',day:'numeric',
    ...(new Date(sent).getFullYear()!==today.getFullYear()?{year:'numeric' as const}:{}),
  });
}
