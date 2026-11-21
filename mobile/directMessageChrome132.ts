import {chatDayLabel121} from './chatChrome121.ts';
import {parseActivityInvitation72} from './activityInvitation72.ts';
import {replyPlans143} from './replyNavigation127.ts';
import type {DirectMessage} from './directMessages';
import type {ActivityInvitation72} from './activityInvitation72';
import type {ReplyJump127} from './replyNavigation127';

/**
 * v132: derived, display-only data for already verified, loaded direct messages.
 * Expensive date formatting, invitation parsing, and reply lookup should run
 * when history changes, NOT on every composer keystroke or scroll event.
 */
export type DirectChromeRow132={
  dayLabel:string;
  previousDayLabel:string;
  timeLabel:string;
  invitation:ActivityInvitation72|null;
  replyPlan:ReplyJump127|null;
};

export function directMessageChrome132(
  messages:readonly DirectMessage[],
  now=Date.now(),
):DirectChromeRow132[]{
  if(!Array.isArray(messages)||messages.length>200||!Number.isFinite(now))return [];
  const replyPlans=replyPlans143(messages);
  let previousDayLabel='';
  return messages.map((message,index)=>{
    const dayLabel=chatDayLabel121(message.sent_at,now);
    const timestamp=Date.parse(message.sent_at);
    const timeLabel=Number.isFinite(timestamp)
      ?new Date(timestamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
    const row:DirectChromeRow132={
      dayLabel,previousDayLabel,timeLabel,
      invitation:message.deleted_at?null:parseActivityInvitation72(message.content),
      replyPlan:replyPlans[index]??null,
    };
    previousDayLabel=dayLabel;
    return row;
  });
}

/** Local scroll position calculation; never infers message read/delivery. */
export function directNearLatest132(
  offset:number,viewport:number,content:number,
  tolerance=90,
):boolean{
  if(![offset,viewport,content,tolerance].every(Number.isFinite)||
    viewport<0||content<0||tolerance<0)return false;
  return offset+viewport>=content-tolerance;
}
