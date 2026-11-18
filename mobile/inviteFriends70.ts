import {isFriendEntry} from './friends.ts';
import type {FriendEntry} from './friends.ts';

/** Account-scoped accepted friends ONLY. Never group members or outgoing requests. */
export function inviteFriends70(response:unknown,query:string):FriendEntry[]{
  if(!Array.isArray(response)||typeof query!=='string'||query.length>80)return [];
  const term=query.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
  const known=new Map<string,FriendEntry>();
  for(const raw of response){
    if(!isFriendEntry(raw)||raw.status!=='friends')continue;
    const id=raw.user_id.trim(),name=raw.display_name.trim().slice(0,80);
    if(!id||id.length>128||!name)continue;
    const next:FriendEntry={user_id:id,display_name:name,status:'friends',updated_at:raw.updated_at};
    if(!known.has(id))known.set(id,next);
  }
  return [...known.values()].filter(row=>row.display_name.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().includes(term))
    .sort((a,b)=>a.display_name.localeCompare(b.display_name,undefined,{sensitivity:'base'})
      ||a.user_id.localeCompare(b.user_id)).slice(0,100);
}
