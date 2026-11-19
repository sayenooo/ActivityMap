import {displayEventTime} from './timeUI.ts';

export type ChatEvent99={
  id:string;title:string;
  start_at?:string|null;end_at?:string|null;
  location_name?:string|null;status?:string|null;
};
export type ChatEventPreview99={
  activityId:string;
  title:string;
  schedule:string;
  venue:string;
  notice:string|null;
};

/**
 * v99 presents only already-loaded activity metadata. It never authorizes
 * attendance, invents a schedule, or obtains a private event directory.
 */
export function chatEventPreview99(
  activity:ChatEvent99|null|undefined,
):ChatEventPreview99|null{
  if(!activity||typeof activity.id!=='string'||!activity.id.trim()||
      typeof activity.title!=='string'||!activity.title.trim())return null;
  const title=activity.title.trim().slice(0,120);
  const start=typeof activity.start_at==='string'?Date.parse(activity.start_at):NaN;
  const end=typeof activity.end_at==='string'?Date.parse(activity.end_at):NaN;
  const validSchedule=Number.isFinite(start)&&Number.isFinite(end)&&end>start;
  const schedule=validSchedule
    ? `${displayEventTime(activity.start_at as string)} – ${displayEventTime(activity.end_at as string)}`
    : 'Schedule unavailable';
  const name=typeof activity.location_name==='string'?activity.location_name.trim():'';
  const venue=name?name.slice(0,160):'Venue unavailable';
  const notice=activity.status==='CANCELLED'?'This activity was cancelled.'
    :activity.status==='COMPLETED'?'This activity is completed.':null;
  return {activityId:activity.id,title,schedule,venue,notice};
}
