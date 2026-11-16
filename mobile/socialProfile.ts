/** Social 1.0 is opt-in, and visible only to authorized activity group members. */
export type SocialProfile = {
  bio: string; is_shared: boolean;
  avatar_version: number; avatar_is_shared: boolean;
};
export type SocialProfileUpdate = Pick<SocialProfile, 'bio' | 'is_shared' | 'avatar_is_shared'>;
export type SharedSocialProfile = { bio: string | null; avatar_version?: number | null };

export function hasAvatar(version: number | null | undefined): boolean {
  return typeof version === 'number' && Number.isSafeInteger(version) && version > 0;
}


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
