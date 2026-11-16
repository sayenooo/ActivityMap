/** Small, zero-dependency messenger media helpers. */
export const REACTION_EMOJIS = ['❤️', '😂', '👍', '🔥', '😮', '😢'] as const;
export const STICKER_PACK = [
  '🥹', '😍', '😭', '😂', '🥳', '💖',
  '🫶', '😎', '😴', '👀', '✨', '🙌',
  '🤍', '🐱', '🧸', '🌷', '🎉', '💀',
] as const;

/** Only allow provider-hosted, direct .gif assets; avoid arbitrary tracking URLs. */
export function isSafeGifUrl(input: string): boolean {
  if (!input || input.length > 1200) return false;
  try {
    const url = new URL(input.trim());
    const host = url.hostname.toLowerCase();
    const approved = /^(?:media[0-9]*\.giphy\.com|i\.giphy\.com|media\.tenor\.com|c\.tenor\.com)$/.test(host);
    return url.protocol === 'https:' && approved &&
      url.pathname.toLowerCase().endsWith('.gif') &&
      !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

/** Until the FastAPI reply route is deployed, a 422 may come from its
 * legacy request schema. Keep the user's reply usable as a visible quote,
 * but never silently truncate the text they typed. */
export function legacyQuotedReplyContent(
  text: string,
  source?: { content: string; sender_name?: string | null },
): string | null {
  if (!source || !text.trim()) return null;
  const name = source.sender_name?.trim().slice(0, 50) || 'Participant';
  const original = source.content.trim().replace(/\s+/g, ' ').slice(0, 120);
  const prefix = `↪ ${name}: ${original}\n\n`;
  return text.length + prefix.length <= 3000 ? prefix + text : null;
}
