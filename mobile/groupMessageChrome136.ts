import {replyPlans143} from './replyNavigation127.ts';
import type {ReplyJump127} from './replyNavigation127';

/**
 * v136: Group chat virtualizes rows, but previously each render recalculated
 * localized day headers and scanned the full thread for Reply navigation.
 * Compute those presentation hints once per authenticated visible history.
 * No network, message mutation, identity inference or permission shortcuts.
 */
export type GroupChromeRow136={
  id:string;
  sent_at:string;
  reply_to_id?:string|null;
  deleted_at?:string|null;
};

export type GroupChrome136={
  day:string;
  previousDay:string;
  replyPlan:ReplyJump127|null;
};

export function groupMessageChrome136(
  messages:readonly GroupChromeRow136[],
):GroupChrome136[]{
  // History is already bounded/authorized by the caller. Keep all loaded
  // rows so a future larger server page never silently loses day separators.
  if(!Array.isArray(messages))return [];
  const replyPlans=replyPlans143(messages);
  const labels=new Map<string,string>();
  const formatter=new Intl.DateTimeFormat('en-GB',{
    weekday:'short',day:'numeric',month:'short',year:'numeric',
  });
  let previousDay='';
  return messages.map((message,index)=>{
    const parsed=typeof message?.sent_at==='string'
      ?new Date(message.sent_at):new Date(NaN);
    const valid=Number.isFinite(parsed.getTime());
    const dayKey=valid?parsed.toDateString():'';
    let day='';
    if(valid){
      const existing=labels.get(dayKey);
      if(existing!==undefined)day=existing;
      else{
        day=formatter.format(parsed);
        labels.set(dayKey,day);
      }
    }
    const chrome={
      day,previousDay,
      // Preserve v127's existing 200-row validated, same-thread-only behavior.
      replyPlan:replyPlans[index]??null,
    };
    previousDay=day;
    return chrome;
  });
}
