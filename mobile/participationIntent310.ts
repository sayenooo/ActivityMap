import {canLeaveActivity} from './activityDetails.ts';
import type {ActivityDetailData,ParticipationDetailData} from './activityDetails.ts';

export type ParticipationIntent310='join'|'leave';

/** Presentation/intent gate only. The database still authorizes membership. */
export function participationMethod310(
 intent:ParticipationIntent310,activity:ActivityDetailData,
 membership:ParticipationDetailData|null,userId:string,now:number,
):'POST'|'DELETE'|null{
 if(!userId||activity.organizer_id===userId||!canLeaveActivity(activity,now))return null;
 if(membership!==null&&membership.activity_id!==activity.id)return null;
 if(membership!==null&&membership.left_at!==null&&
    (typeof membership.left_at!=='string'||!Number.isFinite(Date.parse(membership.left_at))))return null;
 const joined=membership!==null&&membership.left_at===null;
 if(intent==='leave')return joined?'DELETE':null;
 if(intent==='join')return !joined&&activity.registration_open===true?'POST':null;
 return null;
}
