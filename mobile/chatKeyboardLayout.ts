/**
 * iPhone keyboard geometry uses screen coordinates from KeyboardEvent and
 * measureInWindow() on the chat's root. Both are logical (dp/pt) units.
 * Unlike a fixed keyboard-height inset this is safe if Expo/iOS has already
 * resized the app window or when the keyboard changes height.
 */
export function chatKeyboardOverlap(rootY: number, rootHeight: number, keyboardScreenY: number): number {
  if (![rootY, rootHeight, keyboardScreenY].every(Number.isFinite) || rootHeight <= 0) return 0;
  const rootBottom = rootY + rootHeight;
  if (keyboardScreenY >= rootBottom) return 0;
  return Math.max(0, Math.min(rootHeight, Math.ceil(rootBottom - Math.max(rootY, keyboardScreenY))));
}
