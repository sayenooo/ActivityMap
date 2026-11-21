import {buildActivityInvitation,canShareActivity} from './activityShare.ts';
import {isPublicActivityId74} from './activityInvitation74.ts';
import type {MyEventActivity,MyEventParticipation,MyEventRow} from './myEvents.ts';
import type {DirectPeer} from './directMessages.ts';

export type PreparedMyEventInvite87={
  accountId:string;peerId:string;activityId:string;text:string;origin:'my-events';
};

/**
 * Only a real authenticated, current member of an active, unexpired event.
 * My Events rows must not infer open/closed registration from missing fields.
 * This is a UI eligibility check, not an authentication or membership grant.
 */
export function canInviteMyEvent87(
  row:MyEventParticipation|null|undefined,now:number,
):boolean{
  if(!row||row.left_at!==null||!Number.isFinite(now)||!row.activity)return false;
  const activity:MyEventActivity=row.activity;
  return isPublicActivityId74(activity.id)&&
    row.activity_id===activity.id&&
    typeof activity.registration_open==='boolean'&&
    canShareActivity({
      id:activity.id,title:activity.title,location_name:activity.location_name,
      start_at:activity.start_at,end_at:activity.end_at,
      status:activity.status,registration_open:activity.registration_open,
    },now);
}

/** Draft only: never send an API request, accept friendship, or join an event. */
export function prepareMyEventInvite87(
  row:MyEventRow,peer:DirectPeer,accountId:string,now:number,
):PreparedMyEventInvite87|null{
  if(!canInviteMyEvent87(row,now)||!isPublicActivityId74(accountId)||
    !peer||!isPublicActivityId74(peer.user_id)||peer.user_id===accountId||
    typeof peer.display_name!=='string'||!peer.display_name.trim()||
    peer.display_name.length>80)return null;
  const activity=row.activity;
  if(typeof activity.registration_open!=='boolean')return null;
  let text:string;
  try{
    text=buildActivityInvitation({
      id:activity.id,title:activity.title,location_name:activity.location_name,
      start_at:activity.start_at,end_at:activity.end_at,status:activity.status,
      registration_open:activity.registration_open,
    },now);
  }catch{return null;}
  if(text.length>2000)return null;
  return {accountId,peerId:peer.user_id,activityId:activity.id,text,origin:'my-events'};
}
