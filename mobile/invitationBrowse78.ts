import {validDirectMessage} from './directMessages.ts';
import {parseActivityInvitation72} from './activityInvitation72.ts';

export type ChatInvitation78={id:string;title:string;sentAt:string;activityId?:string};
const MESSAGE_ID78=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

/**
 * Only inspect the last 100 already-authenticated private messages. Cards
 * can be incoming/outgoing and read/unread; this list is not an unread count,
 * booking confirmation, permission or server-wide invitation history.
 */
export function listChatInvitations78(value:unknown):ChatInvitation78[]{
  if(!Array.isArray(value)||value.length>100)return [];
  const unique=new Map<string,ChatInvitation78>();
  for(const item of value){
    if(!validDirectMessage(item)||!MESSAGE_ID78.test(item.id)||item.deleted_at!=null)continue;
    const parsed=parseActivityInvitation72(item.content);
    if(!parsed||!Number.isFinite(Date.parse(item.sent_at)))continue;
    unique.set(item.id,{
      id:item.id,title:parsed.title,sentAt:item.sent_at,
      ...(parsed.activityId?{activityId:parsed.activityId}:{})
    });
  }
  return [...unique.values()].sort((a,b)=>
    Date.parse(a.sentAt)-Date.parse(b.sentAt)||a.id.localeCompare(b.id));
}

/** Wrap through all available invitation cards, with no assumed initial focus. */
export function navigateChatInvitation78(
  items:readonly ChatInvitation78[],currentId:string|null,direction:-1|1,
):ChatInvitation78|null{
  if(!items.length||(direction!==-1&&direction!==1))return null;
  const index=items.findIndex(item=>item.id===currentId);
  const next=index<0?(direction===1?0:items.length-1)
    :(index+direction+items.length)%items.length;
  return items[next]??null;
}
