import {chatEditConflict287} from './chatEditConflict287.ts';
import type {ChatEditVersion287} from './chatEditConflict287.ts';

/** v288: classify an authenticated edit ACK against latest committed history.
 * An ACK is NOT proof that the same message remains current after a poll.
 * Return 'apply' if it may be merged into an unchanged row, 'confirmed' if
 * that exact ACK is already visible, and 'conflict' otherwise.
 * The caller independently checks session/intent and newer typing.
 */
export type ChatEditAck288='apply'|'confirmed'|'conflict';
export function chatEditAck288(
  original:ChatEditVersion287|null|undefined,
  saved:ChatEditVersion287|null|undefined,
  live:ChatEditVersion287|null|undefined,
  submittedText:unknown,
):ChatEditAck288{
  if(!original||!saved||!live||
     typeof submittedText!=='string'||!submittedText.trim()||
     saved.content!==submittedText.trim()||
     saved.id!==original.id||
     saved.sender_id!==original.sender_id||
     saved.sent_at!==original.sent_at||
     !!saved.deleted_at)return 'conflict';
  const state=chatEditConflict287(original,live);
  if(state==='ready')return 'apply';
  // The parent's state may already have incorporated the server ACK.
  // Match both server content and the edit version, not just message ID.
  if(state==='changed'&&saved.content===live.content&&
     typeof saved.edited_at==='string'&&!!saved.edited_at&&
     saved.edited_at===live.edited_at)return 'confirmed';
  return 'conflict';
}
