import type {ParticipationDetailData} from './activityDetails.ts';

export type PostJoinChat97={
  kind:'hidden'|'checking'|'ready'|'read-only';
  title:string;
  description:string;
  canOpen:boolean;
  buttonLabel:string|null;
};

/**
 * v97 is presentation-only. Never assume chat access from a Join POST:
 * a verified matching membership AND a server-returned chat are required.
 */
export function postJoinChat97(
  activityId:string,
  membership:ParticipationDetailData|null,
  membershipReady:boolean,
  signedIn:boolean,
  isOrganizer:boolean,
  chat:{status:'ACTIVE'|'READ_ONLY';closes_at:string}|null,
  busy:boolean,
):PostJoinChat97{
  const hidden:PostJoinChat97={
    kind:'hidden',title:'',description:'',canOpen:false,buttonLabel:null,
  };
  // Fail closed on blank or malformed runtime identifiers even if an API
  // accidentally returns a matching non-string membership id.
  if(!signedIn||isOrganizer||!membershipReady||
      typeof activityId!=='string'||!activityId.trim()||
      !membership||membership.activity_id!==activityId||
      membership.left_at!==null||
      !['JOINED','CHECKED_IN'].includes(membership.attendance_status))return hidden;
  if(busy||!chat||!['ACTIVE','READ_ONLY'].includes(chat.status))return {
    kind:'checking',
    title:'Chat access pending',
    description:'You are registered. Waiting for the server to verify group chat access.',
    canOpen:false,
    buttonLabel:null,
  };
  if(chat.status==='READ_ONLY')return {
    kind:'read-only',
    title:'Group chat is read-only',
    description:'You can review the conversation, but sending messages is unavailable.',
    canOpen:true,
    buttonLabel:'Read group chat',
  };
  return {
    kind:'ready',
    title:'Your group is ready',
    description:'Meet the other participants in the event chat.',
    canOpen:true,
    buttonLabel:'Open group chat',
  };
}
