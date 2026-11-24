import {isFriendEntry} from './friends.ts';
import type {FriendEntry} from './friends.ts';

const uuid291=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Validate only server-returned accepted friends. No global user search,
 * inferred friendships, previous-account cache or direct-message side effect.
 * Conflicting duplicate entries fail closed instead of choosing a status.
 */
export function acceptedFriends291(payload:unknown,accountId:string):FriendEntry[]|null{
  if(!Array.isArray(payload)||!uuid291.test(accountId))return null;
  const byId=new Map<string,FriendEntry>();
  const ambiguous=new Set<string>();
  for(const raw of payload){
    if(!isFriendEntry(raw)||!uuid291.test(raw.user_id)||raw.user_id===accountId||
       !raw.display_name.trim())continue;
    const prev=byId.get(raw.user_id);
    if(prev&&(prev.status!==raw.status||prev.display_name!==raw.display_name)){
      ambiguous.add(raw.user_id);continue;
    }
    if(!prev)byId.set(raw.user_id,raw);
  }
  return [...byId.values()].filter(row=>row.status==='friends'&&!ambiguous.has(row.user_id));
}

export function searchAcceptedFriends291(rows:readonly FriendEntry[],query:string):FriendEntry[]{
  const needle=query.trim().slice(0,80).toLocaleLowerCase();
  if(!needle)return [...rows];
  return rows.filter(row=>row.display_name.toLocaleLowerCase().includes(needle));
}
