/**
 * A chat member preview is intentionally NOT a global public user profile.
 * Only the current activity's server-authorized member directory can verify it.
 * Do not merge message sender snapshots, email, contacts or JWT metadata here.
 */
export type AuthorizedMember = {
  user_id: string;
  display_name: string;
  role: 'Organizer' | 'Admin' | 'Participant';
};

export function verifiedMemberFromDirectory(
  rows: AuthorizedMember[],
  userId: string | null,
): AuthorizedMember | null {
  if (!userId) return null;
  const member = rows.find(row => row.user_id === userId);
  if (!member || typeof member.display_name !== 'string' ||
      (member.role !== 'Organizer' && member.role !== 'Admin' && member.role !== 'Participant')) return null;
  const name = member.display_name.trim().slice(0, 80);
  if (!name) return null;
  // Whitelist the *only* public fields; do not spread arbitrary server metadata.
  return { user_id: member.user_id, display_name: name, role: member.role };
}

export function memberAvatarInitial(displayName: string): string {
  return Array.from(displayName.trim())[0]?.toLocaleUpperCase() || '?';
}
