/**
 * ActivityMap v135 — keyboard/composer viewport safety.
 *
 * A software keyboard can resize the message viewport several times while it
 * animates. Follow the bottom only when the user was already reading the most
 * recent messages. Never override an intentional scroll to older history or a
 * selected search hit. Pure presentation decision; no network or permissions.
 */
export function shouldFollowComposer135(
  searching:unknown,
  followingLatest:unknown,
):boolean {
  return searching===false&&followingLatest===true;
}

/**
 * Avoid expensive list rerenders on every native onScroll event.
 * The caller is responsible for computing the current bottom threshold
 * using its existing 90pt rule before invoking this guard.
 */
export function shouldUpdateLatestIndicator135(
  previous:unknown,
  current:unknown,
):boolean {
  return typeof previous==='boolean'&&typeof current==='boolean'&&previous!==current;
}
