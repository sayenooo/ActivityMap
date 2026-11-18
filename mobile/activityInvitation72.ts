import {isPublicActivityId74,PUBLIC_EVENT_ID_PREFIX74} from './activityInvitation74.ts';

/**
 * v72: Detect only the exact public-text invitation emitted by activityShare.ts.
 * This is an untrusted chat message, NOT an event link, a booking or an ID.
 * A match enables a search in existing public Explore results, nothing else.
 */
export type ActivityInvitation72={
  title:string;
  location:string;
  when:string;
  activityId?:string;
};

const OPEN='Check availability in ActivityMap before joining.';
const CLOSED='Registration is currently closed. Check the activity details for updates.';

function safeField(value:string,max:number):boolean{
  return value.length>0&&value.length<=max&&value.trim()===value&&
    !/[\u0000-\u001f\u007f-\u009f]/.test(value);
}

export function parseActivityInvitation72(value:unknown):ActivityInvitation72|null{
  if(typeof value!=='string'||value.length>2000)return null;
  const rows=value.replace(/\r\n/g,'\n').split('\n');
  // Legacy invitations have 8 lines; v74 optionally adds a public event UUID.
  if((rows.length!==8&&rows.length!==9)||rows[0]!=='✨ ActivityMap invitation'||
    rows[1]!==''||rows[5]!=='')return null;
  const title=rows[2];
  if(!safeField(title,120))return null;
  if(!rows[3].startsWith('📅 ')||!safeField(rows[3].slice(3),160))return null;
  if(!rows[4].startsWith('📍 ')||!safeField(rows[4].slice(3),160))return null;
  if(rows[6]!==OPEN&&rows[6]!==CLOSED)return null;
  if(rows[7]!==`Open ActivityMap → Explore and search for "${title}".`)return null;
  if(rows.length===9){
    if(!rows[8].startsWith(PUBLIC_EVENT_ID_PREFIX74))return null;
    const activityId=rows[8].slice(PUBLIC_EVENT_ID_PREFIX74.length);
    if(!isPublicActivityId74(activityId))return null;
    return {title,when:rows[3].slice(3),location:rows[4].slice(3),
      activityId:activityId.toLowerCase()};
  }
  return {title,when:rows[3].slice(3),location:rows[4].slice(3)};
}
