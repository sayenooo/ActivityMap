import {activityAvailability} from './activityDetails.ts';
import type {ActivityDetailData} from './activityDetails.ts';
import type {JoinJourney} from './activityJoinJourney39.ts';

export type ActivityOverview66={
  dateLabel:string;
  timeLabel:string;
  durationLabel:string;
  capacityLabel:string;
  participationLabel:string;
  phaseLabel:string;
};

/**
 * v66: summary of existing verified fields only. Capacity is NOT
 * an attendee count. No network, invented members, device GPS, or permissions.
 */
export function activityOverview66(
  activity:ActivityDetailData,
  journeyStatus:JoinJourney['status'],
  now:number,
):ActivityOverview66{
  const start=Date.parse(activity.start_at);
  const end=Date.parse(activity.end_at);
  const valid=Number.isFinite(start)&&Number.isFinite(end)&&end>start;
  const dateLabel=valid?new Intl.DateTimeFormat('en-GB',{
    weekday:'short',day:'numeric',month:'short',year:'numeric',
  }).format(new Date(start)):'Date unavailable';
  const timeFormat=new Intl.DateTimeFormat('en-GB',{
    hour:'2-digit',minute:'2-digit',hour12:false,
  });
  const overnight66=valid&&new Date(start).toDateString()!==new Date(end).toDateString();
  const endDay66=overnight66?' · ends '+new Intl.DateTimeFormat('en-GB',{
    day:'numeric',month:'short',
  }).format(new Date(end)):'';
  const timeLabel=valid?timeFormat.format(new Date(start))+'–'+
    timeFormat.format(new Date(end))+endDay66:'Time unavailable';
  const minutes=valid?Math.round((end-start)/60_000):0;
  const days=minutes>=1?Math.floor(minutes/1440):0;
  const hours=minutes>=1?Math.floor((minutes%1440)/60):0;
  const restMinutes=minutes>=1?minutes%60:0;
  const durationLabel=!valid||minutes<1?'Duration unavailable':
    [days?`${days}d`:null,hours?`${hours}h`:null,
      restMinutes?`${restMinutes}m`:null].filter(Boolean).join(' ');

  const cap=activity.capacity;
  const capacityLabel=cap===null?'No capacity limit':
    typeof cap==='number'&&Number.isSafeInteger(cap)&&cap>0?
    `Up to ${cap} participants`:'Capacity unavailable';
  const labels:Record<JoinJourney['status'],string>={
    guest:'Sign in to join',
    loading:'Checking your registration',
    organizer:'You organize this',
    joined:'You are attending',
    available:'Not joined',
    unavailable:'Registration unavailable',
  };
  // The server-supplied activity status and clock always take precedence.
  const phaseLabel=activity.status!=='ACTIVE'?
    activityAvailability(activity,now):
    !valid||!Number.isFinite(now)?'Schedule unavailable':
    now>=end?'Ended':
    now>=start?'Happening now':activityAvailability(activity,now);
  return {dateLabel,timeLabel,durationLabel,capacityLabel,
    participationLabel:labels[journeyStatus],phaseLabel};
}
