/** v215: Save Message owns a synchronous, session-scoped request lock.
 * Late A responses must not release B's lock, including A -> B -> A.
 */
export type GroupSaveLock215 = { revision: number; messageId: string | null };
export function groupSaveLocked215(lock: GroupSaveLock215, revision: number): boolean {
  return lock.revision === revision && lock.messageId !== null;
}
export function releaseGroupSave215(
  lock: GroupSaveLock215, revision: number, messageId: string,
): GroupSaveLock215 {
  return lock.revision === revision && lock.messageId === messageId
    ? {revision, messageId: null} : lock;
}
