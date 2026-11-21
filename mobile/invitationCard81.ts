import {validDirectMessage} from './directMessages.ts';
import type {DirectMessage} from './directMessages.ts';
import type {ChatInvitation78} from './invitationBrowse78.ts';
import {parseActivityInvitation72} from './activityInvitation72.ts';
import type {ActivityInvitation72} from './activityInvitation72.ts';

/**
 * v81: A card is displayable only if its actual, currently loaded DM still
 * matches the v78 index. Edits/deletes must not leave a stale actionable card.
 * Parsing is text validation, not confirmation that an event is still active.
 */
export function invitationCardDetails81(card:ChatInvitation78|unknown,message:DirectMessage|unknown):
  ActivityInvitation72|null{
  if(!card||typeof card!=='object'||!validDirectMessage(message)||message.deleted_at!=null)
    return null;
  const entry=card as Record<string,unknown>;
  if(typeof entry.id!=='string'||typeof entry.title!=='string'||
    typeof entry.sentAt!=='string'||entry.id!==message.id||
    entry.sentAt!==message.sent_at)return null;
  const parsed=parseActivityInvitation72(message.content);
  if(!parsed||parsed.title!==entry.title||
    (parsed.activityId??null)!==(entry.activityId??null))return null;
  return parsed;
}

export type InvitationAction81='view'|'find';
/** Exact-ID invitations may only open through the current public ID validator. */
export function invitationQuickAction81(
  details:ActivityInvitation72|null,canView:boolean,canFind:boolean,
):InvitationAction81|null{
  if(!details)return null;
  if(details.activityId)return canView?'view':null;
  return canFind?'find':null;
}
