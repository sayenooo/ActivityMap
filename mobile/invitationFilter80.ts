import type {DirectMessage} from './directMessages.ts';
import {validDirectMessage} from './directMessages.ts';
import type {ChatInvitation78} from './invitationBrowse78.ts';

export type InvitationDirection80='all'|'received'|'sent';

const UUID80=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const foldTitle80=(value:string):string=>value.normalize('NFKD')
  .replace(/\p{M}/gu,'').toLocaleLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();

/**
 * Filters ONLY already validated invitations and their loaded authenticated DM
 * senders. This is a local title search; it does not inspect other chat text,
 * make requests, derive unread state, or change friendship permissions.
 */
export function filterChatInvitations80(
  cards:readonly ChatInvitation78[],messages:readonly DirectMessage[],
  currentUserId:string,search:string,direction:InvitationDirection80,
):ChatInvitation78[]{
  if(!Array.isArray(cards)||cards.length>100||!Array.isArray(messages)||
    messages.length>100||typeof currentUserId!=='string'||
    !UUID80.test(currentUserId)||typeof search!=='string'||search.length>80||
    (direction!=='all'&&direction!=='received'&&direction!=='sent'))return [];
  const terms=foldTitle80(search).split(/\s+/).filter(Boolean);
  const senders=new Map<string,string>();
  for(const message of messages){
    if(validDirectMessage(message)&&UUID80.test(message.id)&&
      UUID80.test(message.sender_id)&&!message.deleted_at)
      senders.set(message.id,message.sender_id);
  }
  return cards.filter(card=>{
    if(!card||typeof card.id!=='string'||!UUID80.test(card.id)||
      typeof card.title!=='string'||!senders.has(card.id))return false;
    const mine=senders.get(card.id)===currentUserId;
    return (direction==='all'||(direction==='sent'?mine:!mine))&&
      terms.every(term=>foldTitle80(card.title).includes(term));
  });
}
