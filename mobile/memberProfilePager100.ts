import {verifiedMemberFromDirectory} from './memberProfile.ts';
import type {AuthorizedMember} from './memberProfile.ts';

export type MemberPager100={
  position:number;
  total:number;
  previousId:string|null;
  nextId:string|null;
};

/**
 * Navigate only members from an already authorized, locally filtered
 * activity directory. No global search or sender-name guessing.
 * Ends do not wrap and bad/unknown selected IDs have no navigation.
 */
export function memberProfilePager100(
  rows:readonly AuthorizedMember[]|null|undefined,
  selectedId:string|null|undefined,
):MemberPager100{
  const empty:MemberPager100={position:0,total:0,previousId:null,nextId:null};
  if(!Array.isArray(rows)||typeof selectedId!=='string'||!selectedId.trim())return empty;
  const unique=new Set<string>();
  const verified:AuthorizedMember[]=[];
  for(const member of rows.slice(0,100)){
    if(!member||typeof member.user_id!=='string'||!member.user_id.trim()||
       unique.has(member.user_id))continue;
    const current=verifiedMemberFromDirectory([member],member.user_id);
    if(!current)continue;
    unique.add(current.user_id);
    verified.push(current);
  }
  const index=verified.findIndex(item=>item.user_id===selectedId);
  if(index<0)return empty;
  return {
    position:index+1,
    total:verified.length,
    previousId:index>0?verified[index-1].user_id:null,
    nextId:index<verified.length-1?verified[index+1].user_id:null,
  };
}
