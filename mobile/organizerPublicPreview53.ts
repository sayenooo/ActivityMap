import type { Draft, ManagedActivity } from './organizerValidation.ts';
import type { ExploreCardEvent } from './ExploreActivityCard';
import { organizerDuration52 } from './organizerScheduleReview52.ts';

export type OrganizerPublicPreview53 = {
  activity: ExploreCardEvent | null;
  issues: string[];
  duration: string | null;
  visibilityNote: string;
};

/**
 * Build a display-only preview from current wizard fields.
 * Never invent unlimited capacity when a numeric entry is malformed.
 * The real publish path still validates and saves through FastAPI.
 */
export function organizerPublicPreview53(
  draft: Draft,
  startAt: string | null,
  endAt: string | null,
  editing: Pick<ManagedActivity, 'id' | 'status'> | null = null,
): OrganizerPublicPreview53 {
  const issues: string[] = [];
  const title=draft.title.trim();
  const category=draft.category.trim();
  const location=draft.locationName.trim();
  const capacityInput=draft.capacity.trim();
  const capacity=capacityInput ? Number(capacityInput) : null;
  if(!title || title.length>120)issues.push('activity title');
  if(!category || category.length>60)issues.push('category');
  if(!location || location.length>200)issues.push('location');
  if(draft.description.length>3000)issues.push('description');
  if(capacityInput && (capacity===null || !Number.isSafeInteger(capacity) || capacity<=0))
    issues.push('capacity');

  const startMs=startAt ? Date.parse(startAt) : Number.NaN;
  const endMs=endAt ? Date.parse(endAt) : Number.NaN;
  const scheduleValid=Number.isFinite(startMs)&&Number.isFinite(endMs)&&endMs>startMs;
  if(!scheduleValid)issues.push('start / end time');

  const duration=scheduleValid ? organizerDuration52(startAt!,endAt!) : null;
  const visibilityNote=editing?.status==='CANCELLED'
    ? 'This activity is cancelled and is not currently listed in Explore.'
    : editing?.status==='COMPLETED'
      ? 'This activity is completed and is not currently listed in Explore.'
      : 'Illustrative card only. Publishing and registration still require server confirmation.';

  return {
    activity:issues.length===0 ? {
      id:editing?.id??'draft-preview',
      status:editing?.status??'ACTIVE',
      title,description:draft.description.trim(),category,
      location_name:location,
      start_at:startAt!,end_at:endAt!,
      capacity,
      registration_open:draft.registrationOpen && (!editing || editing.status==='ACTIVE'),
      attendance_enabled:draft.attendanceEnabled,
      check_in_mode:draft.checkInMode,
    } : null,
    issues,duration,visibilityNote,
  };
}
