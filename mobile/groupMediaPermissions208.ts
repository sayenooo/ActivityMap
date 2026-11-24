/** v208: an organizer may moderate pending group media, while the
 * original sender may remove their own attachment. Confirmation UI is not
 * authorization; this predicate is rechecked immediately before the POST.
 */
export type ModeratableGroupMedia208={
  id?:unknown;
  sender_id?:unknown;
  deleted_at?:unknown;
  media?:{kind?:unknown;status?:unknown}|null;
};
export function canModerateGroupMedia208(
  message:ModeratableGroupMedia208|null|undefined,
  actorId:unknown,
  canManage:boolean,
  action:'approve'|'remove',
):boolean{
  if(!message||typeof message.id!=='string'||message.id.length===0||
    message.id.length>128||message.id.startsWith('local-')||
    !message.media||message.deleted_at)return false;
  const {kind,status}=message.media;
  if(kind!=='photo'&&kind!=='video')return false;
  if(status!=='visible'&&status!=='pending')return false;
  if(action==='approve')return canManage&&status==='pending';
  return canManage||(typeof actorId==='string'&&!!actorId&&
    actorId===message.sender_id);
}
