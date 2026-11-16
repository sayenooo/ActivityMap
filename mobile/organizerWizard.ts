/** UI-only organizer wizard guidance. Backend validation stays authoritative. */
import type { Draft, ManagedActivity } from './organizerValidation.ts';

export type OrganizerStep = 0 | 1 | 2;
export const ORGANIZER_STEPS = [
  'Basics', 'When & where', 'Review & publish',
] as const;

export function organizerStepError(
  step: 0 | 1,
  draft: Draft,
  startAt?: string,
  endAt?: string,
  editing: ManagedActivity | null = null,
  now = Date.now(),
): string | null {
  if (step === 0) {
    if (!draft.title.trim() || draft.title.trim().length > 120)
      return 'Enter an activity title (1–120 characters).';
    if (!draft.category.trim() || draft.category.trim().length > 60)
      return 'Choose a category (1–60 characters).';
    if (draft.description.length > 3000)
      return 'Description must be under 3000 characters.';
    return null;
  }

  if (!draft.locationName.trim() || draft.locationName.trim().length > 200)
    return 'Enter the event location name.';
  const lat = Number(draft.latitude);
  const lon = Number(draft.longitude);
  if (!draft.latitude.trim() || !draft.longitude.trim() ||
    !Number.isFinite(lat) || !Number.isFinite(lon) ||
    Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return 'Tap the map or enter valid coordinates.';
  const start = Date.parse(startAt ?? '');
  const end = Date.parse(endAt ?? '');
  if (!Number.isFinite(start) || !Number.isFinite(end))
    return 'Enter a valid local start and end date/time.';
  if (end <= start)
    return 'End time must be later than start time.';
  if ((!editing || start !== Date.parse(editing.start_at)) &&
    (start <= now || start > now + 14 * 24 * 60 * 60 * 1000))
    return 'Start must be in the future and within the next 14 days.';
  return null;
}

/** Character counters are informational; this never changes user input. */
export function remainingCharacters(value: string, max: number): number {
  return max - value.length;
}
