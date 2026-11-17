import { canJoinActivity, isJoinedToActivity } from './activityDetails.ts';
import type { ActivityDetailData, ParticipationDetailData } from './activityDetails.ts';

/** Joining Journey v39.0 — truthful presentation, not an authorization layer. */
export type JoinJourney = {
  status: 'guest' | 'loading' | 'organizer' | 'joined' | 'available' | 'unavailable';
  title: string;
  explanation: string;
};
export function activityJoinJourney(
  activity: ActivityDetailData,
  membership: ParticipationDetailData | null,
  membershipReady: boolean,
  signedIn: boolean,
  isOrganizer: boolean,
  now: number,
): JoinJourney {
  if (!signedIn) return {
    status: 'guest',
    title: 'Sign in to join',
    explanation: 'You can explore this event without an account. Sign in to request a place.',
  };
  if (!membershipReady) return {
    status: 'loading',
    title: 'Checking your registration…',
    explanation: 'Waiting for your participation status from the server.',
  };
  if (isOrganizer) return {
    status: 'organizer',
    title: 'You organize this event',
    explanation: 'Manage participants and chat from the Organize tab.',
  };
  if (isJoinedToActivity(membership)) return {
    status: 'joined',
    title: 'You’re on the attendee list',
    explanation: 'Your participation is confirmed by the server. Open the group chat when access is available.',
  };
  if (canJoinActivity(activity, now)) return {
    status: 'available',
    title: 'Ready to join?',
    explanation: 'Join to request a place in this activity. Availability and capacity are confirmed by the server.',
  };
  return {
    status: 'unavailable',
    title: 'Joining unavailable',
    explanation: 'This event is closed, ended or no longer accepting registrations.',
  };
}
