/** v287: a message can be edited/deleted in another session while the
 * local Edit composer stays open. Never overwrite that newer version with
 * an older snapshot. This pure comparison does not discard the user's draft.
 */
export type ChatEditVersion287={
  id:string;sender_id:string;sent_at:string;content:string;
  edited_at?:string|null;deleted_at?:string|null;
};
export type ChatEditConflict287='ready'|'missing'|'changed';
export function chatEditConflict287(
  original:ChatEditVersion287|null|undefined,
  current:ChatEditVersion287|null|undefined,
):ChatEditConflict287{
  if(!original||!current||typeof original.id!=='string'||
     !original.id||original.id.startsWith('local-')||
     current.id!==original.id||
     typeof original.sender_id!=='string'||!original.sender_id||
     current.sender_id!==original.sender_id||
     typeof original.sent_at!=='string'||!original.sent_at||
     current.sent_at!==original.sent_at||!!original.deleted_at||!!current.deleted_at||
     typeof current.content!=='string'||
     typeof original.content!=='string')return 'missing';
  if(current.content!==original.content||
     (current.edited_at??null)!==(original.edited_at??null))return 'changed';
  return 'ready';
}
