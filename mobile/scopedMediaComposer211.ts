/** v211: draft GIF links and media tray visibility belong to exactly
 * one authenticated group. Rendering another group must never expose the
 * previous group's private URL, even before effects run.
 */
export type ScopedMediaValue211<T>={scope:string;value:T};

export function scopedMediaValue211<T>(
  activeScope:string,
  stored:ScopedMediaValue211<T>,
  fallback:T,
):T{
  return stored.scope===activeScope?stored.value:fallback;
}
