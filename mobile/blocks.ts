/** Only explicitly caller-owned blocks returned by the authenticated API. */
export type BlockedMember = {
  user_id: string;
  display_name: string;
  blocked_at: string;
};
export type BlockAction = 'block' | 'unblock';

export function isBlockedMember(value: unknown): value is BlockedMember {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.user_id === 'string' && row.user_id.length > 0
    && typeof row.display_name === 'string'
    && typeof row.blocked_at === 'string';
}
