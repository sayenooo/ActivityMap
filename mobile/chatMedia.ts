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
