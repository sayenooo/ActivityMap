import { displayEventTime } from './timeUI.ts';
import {isPublicActivityId74,PUBLIC_EVENT_ID_PREFIX74} from './activityInvitation74.ts';
import type { ActivityDetailData } from './activityDetails';

export type ActivityToShare = Pick<ActivityDetailData,
  'title' | 'location_name' | 'start_at' | 'end_at' | 'status' | 'registration_open'> &
  Partial<Pick<ActivityDetailData,'id'>>;

/** Keep untrusted organizer text on one line in the operating system's share sheet. */
function safeLine(value: string, maxLength: number): string {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength).trim()
    : '';
}

/** No invitation for cancelled, completed, ended or malformed activities. */
export function canShareActivity(activity: ActivityToShare, now = Date.now()): boolean {
  const start = Date.parse(activity.start_at);
  const end = Date.parse(activity.end_at);
  return activity.status === 'ACTIVE' && Number.isFinite(now) &&
    Number.isFinite(start) && Number.isFinite(end) && end > start && end > now &&
    safeLine(activity.title, 120).length > 0 &&
    safeLine(activity.location_name, 160).length > 0;
}

/**
 * Share only public-facing activity metadata. There is intentionally no
 * fabricated app link, membership/chat link, account ID or access token.
 */
export function buildActivityInvitation(activity: ActivityToShare, now = Date.now()): string {
  if (!canShareActivity(activity, now)) throw new Error('Activity is no longer available to share.');
  const title = safeLine(activity.title, 120);
  const location = safeLine(activity.location_name, 160);
  const lines=[
    '✨ ActivityMap invitation',
    '',
    title,
    `📅 ${displayEventTime(activity.start_at)}`,
    `📍 ${location}`,
    '',
    activity.registration_open
      ? 'Check availability in ActivityMap before joining.'
      : 'Registration is currently closed. Check the activity details for updates.',
    `Open ActivityMap → Explore and search for "${title}".`,
  ];
  // A public UUID disambiguates events with identical names. It cannot grant access.
  if(isPublicActivityId74(activity.id))lines.push(`${PUBLIC_EVENT_ID_PREFIX74}${activity.id.toLowerCase()}`);
  return lines.join('\n');
}
