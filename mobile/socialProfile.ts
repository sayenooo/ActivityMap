/** Social 1.0 is opt-in, and visible only to authorized activity group members. */
export type SocialProfile = { bio: string; is_shared: boolean };
export type SharedSocialProfile = { bio: string | null };

export function normalizeBio(value: string): string {
  return value.trim();
}

export function validateBio(value: string): string | null {
  const text = normalizeBio(value);
  if (Array.from(text).length > 160) return 'About me must be 160 characters or fewer.';
  if (Array.from(text).some(ch => /\p{C}/u.test(ch))) {
    return 'About me cannot include control characters.';
  }
  return null;
}

export function visibleMemberBio(value: SharedSocialProfile | null | undefined): string | null {
  const bio = value?.bio;
  if (typeof bio !== 'string') return null;
  const trimmed = bio.trim();
  return trimmed && !validateBio(trimmed) ? trimmed : null;
}
