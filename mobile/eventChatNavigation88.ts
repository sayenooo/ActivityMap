import {parseActivityInvitation72} from './activityInvitation72.ts';
import {invitationCardDetails81} from './invitationCard81.ts';
import {isPublicActivityId74} from './activityInvitation74.ts';
import type {ActivityInvitation72} from './activityInvitation72.ts';
import type {ChatInvitation78} from './invitationBrowse78.ts';
import type {DirectMessage,DirectPeer} from './directMessages.ts';

export type EventShortcut88=ActivityInvitation72&{
  activityId:string;source:'draft'|'conversation';
};

/**
 * A verified public ID is only a hint to CHECK public Explore on tap.
 * Prefer the user's explicit unsent invitation, then the most recent
 * unmodified, undeleted, currently loaded DM invitation.
 */
export function eventChatShortcut88(
  draft:unknown,cards:readonly ChatInvitation78[]|unknown,
  messages:readonly DirectMessage[]|unknown,
):EventShortcut88|null{
  const prepared=parseActivityInvitation72(draft);
  if(prepared?.activityId&&isPublicActivityId74(prepared.activityId))
    return {...prepared,activityId:prepared.activityId,source:'draft'};
  if(!Array.isArray(cards)||!Array.isArray(messages)||
    cards.length>100||messages.length>100)return null;
  for(let i=cards.length-1;i>=0;i--){
    const card=cards[i] as ChatInvitation78|undefined;
    if(!card?.activityId||!isPublicActivityId74(card.activityId))continue;
    const message=messages.find(item=>item?.id===card.id);
    const current=invitationCardDetails81(card,message);
    if(current?.activityId&&isPublicActivityId74(current.activityId))
      return {...current,activityId:current.activityId,source:'conversation'};
  }
  return null;
}

export type PrivateChatReturn88={
  accountId:string;activityId:string;peer:DirectPeer;
};

/** Keep navigation bounded to the same signed-in account and exact event. */
export function canReturnToPrivateChat88(
  context:PrivateChatReturn88|null|undefined,accountId:unknown,
  activityId:unknown,
):context is PrivateChatReturn88{
  return !!context&&typeof accountId==='string'&&
    isPublicActivityId74(accountId)&&isPublicActivityId74(activityId)&&
    context.accountId===accountId&&context.activityId===activityId&&
    !!context.peer&&isPublicActivityId74(context.peer.user_id)&&
    context.peer.user_id!==accountId&&
    typeof context.peer.display_name==='string'&&
    context.peer.display_name.trim().length>0&&
    context.peer.display_name.length<=80;
}
