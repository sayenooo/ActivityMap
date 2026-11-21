import {isFriendEntry} from './friends.ts';
import type {FriendEntry} from './friends.ts';

export type FriendsHub69={
  incoming:FriendEntry[];
  quickChats:FriendEntry[];
  incomingTotal:number;
  friendsTotal:number;
};

/**
 * Only the current account's validated /me/friends records are accepted.
 * No public people search, activity member data, hidden personal fields,
 * cross-account cache, background requests or guessed friendships.
 */
export function friendsHub69(rows:readonly FriendEntry[]|null|undefined):FriendsHub69{
  if(!Array.isArray(rows))return {incoming:[],quickChats:[],incomingTotal:0,friendsTotal:0};
  const unique=new Map<string,FriendEntry>();
  const stamp=(value:string)=>{
    const parsed=Date.parse(value);
    return Number.isFinite(parsed)?parsed:Number.NEGATIVE_INFINITY;
  };
  for(const raw of rows){
    if(!isFriendEntry(raw))continue;
    const id=raw.user_id.trim();
    const name=raw.display_name.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,80);
    if(!id||id.length>128||!name)continue;
    const item:FriendEntry={user_id:id,display_name:name,status:raw.status,
      updated_at:raw.updated_at};
    const previous=unique.get(id);
    if(!previous||stamp(item.updated_at)>stamp(previous.updated_at))
      unique.set(id,item);
  }
  const entries=[...unique.values()];
  const incoming=entries.filter(item=>item.status==='incoming')
    .sort((a,b)=>stamp(b.updated_at)-stamp(a.updated_at)||
      a.user_id.localeCompare(b.user_id));
  const friends=entries.filter(item=>item.status==='friends')
    .sort((a,b)=>a.display_name.localeCompare(b.display_name,undefined,
      {sensitivity:'base'})||a.user_id.localeCompare(b.user_id));
  return {incoming:incoming.slice(0,2),quickChats:friends.slice(0,3),
    incomingTotal:incoming.length,friendsTotal:friends.length};
}
