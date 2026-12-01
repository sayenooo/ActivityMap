import {canJoinActivity,canLeaveActivity} from './activityDetails.ts';
import type {ActivityDetailData} from './activityDetails.ts';
import type {JoinJourney} from './activityJoinJourney39.ts';

export type JoinReadiness96={
  title:string;
  description:string;
  footerHint:string;
  tone:'ready'|'confirmed'|'warning'|'neutral';
};

/**
 * v96 only explains the EXISTING server-backed joining journey.
 * It does not authorize a join, assume capacity, or change membership.
 */
export function activityJoinReadiness96(
  activity:ActivityDetailData,
  journey:JoinJourney,
  busy:boolean,
  now:number,
):JoinReadiness96{
  if(journey.status==='guest')return {
    title:'Sign in to participate',tone:'neutral',
    description:'Explore the event now; sign in from Explore before requesting a place.',
    footerHint:'Sign in is required to join.',
  };
  if(journey.status==='loading')return {
    title:'Checking participation',tone:'neutral',
    description:'Waiting for your registration status from the server.',
    footerHint:'Checking your membership…',
  };
  if(journey.status==='organizer')return {
    title:'You are the organizer',tone:'confirmed',
    description:'Manage this event and its participants in Organize.',
    footerHint:'Organizers manage attendance instead of joining as participants.',
  };
  // A request may still be in flight. Never announce that a new join succeeded
  // simply because the API registration flag is open.
  if(busy)return {
    title:'Updating participation…',tone:'neutral',
    description:'Waiting for the server to finish this request.',
    footerHint:'Please wait for the server response.',
  };
  if(journey.status==='joined')return {
    title:'Your place is confirmed',tone:'confirmed',
    description:'Your participation was verified by the server. Group chat requires separate access.',
    footerHint:canLeaveActivity(activity,now)?'You are joined. Leaving requires confirmation.':'You are joined. Leaving is unavailable after the event starts or closes.',
  };
  // v39 availability is presentation state, while this fresh check protects
  // against a previously-open event expiring while Details is visible.
  if(journey.status==='available'&&canJoinActivity(activity,now))return {
    title:'Ready to request a place',tone:'ready',
    description:'Review the time and meeting place, then tap Join activity below.',
    footerHint:'The server confirms registration and capacity after you tap Join.',
  };
  if(activity?.status==='CANCELLED')return {
    title:'Event cancelled',tone:'warning',
    description:'The organizer cancelled this activity. New registrations are unavailable.',
    footerHint:'Joining is disabled for cancelled events.',
  };
  if(activity?.status==='COMPLETED')return {
    title:'Event completed',tone:'warning',
    description:'This activity is marked completed. New registrations are unavailable.',
    footerHint:'Joining is disabled for completed events.',
  };
  const end=typeof activity?.end_at==='string'?Date.parse(activity.end_at):NaN;
  if(!Number.isFinite(now)||!Number.isFinite(end))return {
    title:'Schedule unavailable',tone:'warning',
    description:'The event schedule cannot be verified. Joining is unavailable.',
    footerHint:'Joining is disabled until a valid schedule is available.',
  };
  if(end<=now)return {
    title:'Event ended',tone:'warning',
    description:'The event has ended, so new registrations are unavailable.',
    footerHint:'Joining is disabled after the event ends.',
  };
  const start=typeof activity?.start_at==='string'?Date.parse(activity.start_at):NaN;
  if(!Number.isFinite(start)||end<=start)return {
    title:'Schedule unavailable',tone:'warning',
    description:'The event schedule cannot be verified.',
    footerHint:'Joining is disabled until a valid schedule is available.',
  };
  if(now>=start&&activity.status==='ACTIVE')return {
    title:'Event started',tone:'warning',
    description:'Registration ends when the event starts.',
    footerHint:'Joining is disabled after the event starts.',
  };
  if(activity?.registration_open===false)return {
    title:'Registration closed',tone:'warning',
    description:'Registration is not accepting new participants right now.',
    footerHint:'Joining is disabled while registration is closed.',
  };
  return {
    title:'Registration unavailable',tone:'warning',
    description:'Participation cannot currently be requested for this event.',
    footerHint:'Joining is unavailable. Review the event status.',
  };
}
