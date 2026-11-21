/**
 * My Events group-chat refresh safety. This never grants membership; only
 * a fresh authenticated chat-access result can enable the message composer.
 */
export type JoinedChatAccess118 = {
  status: 'ACTIVE' | 'READ_ONLY';
  closes_at: string;
  notice: string | null;
};

export function joinedChatDenied118(reason: unknown): boolean {
  if (reason instanceof Error && reason.message === 'Please sign in again.') return true;
  if (!reason || typeof reason !== 'object' || !('status' in reason)) return false;
  const status = reason.status;
  return status === 401 || status === 403 || status === 404 || status === 410;
}

export function safeJoinedChat118(
  lastConfirmed: JoinedChatAccess118 | null, verified: boolean,
): JoinedChatAccess118 | null {
  if (!lastConfirmed || verified || lastConfirmed.status === 'READ_ONLY') return lastConfirmed;
  return {
    ...lastConfirmed,
    status: 'READ_ONLY',
    notice: 'Connection interrupted. Sending is paused until chat access is verified.',
  };
}

export function nextJoinedChatRefresh118(failures: number, denied = false): number {
  if (denied) return 30_000;
  if (!Number.isSafeInteger(failures) || failures <= 0) return 2_000;
  return Math.min(30_000, 3_000 * 2 ** Math.min(4, failures));
}
