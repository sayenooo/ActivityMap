import {verifiedMemberFromDirectory} from './memberProfile.ts';
import type {AuthorizedMember} from './memberProfile.ts';

export type PeopleRole68='all'|'Organizer'|'Admin'|'Participant';

function foldName68(value:string):string{
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}

/**
 * Filter ONLY members returned from the current authenticated activity's
 * existing /members endpoint. Public display names only; never global search.
 * The 100-row cap matches the existing authorized member-directory contract.
 */
export function filterActivityPeople68(
  rows:readonly AuthorizedMember[]|null|undefined,
  query:string,
  role:PeopleRole68='all',
):AuthorizedMember[]{
  if(!Array.isArray(rows)||!['all','Organizer','Admin','Participant'].includes(role))return [];
  const terms=foldName68(typeof query==='string'?query.slice(0,80):'')
    .split(' ').filter(Boolean);
  const unique=new Map<string,AuthorizedMember>();
  for(const member of rows.slice(0,100)){
    if(!member||typeof member.user_id!=='string'||!member.user_id||unique.has(member.user_id))
      continue;
    const sanitized=verifiedMemberFromDirectory([member],member.user_id);
    if(sanitized) unique.set(sanitized.user_id,sanitized);
  }
  return [...unique.values()].filter(member=>{
    if(role!=='all'&&member.role!==role)return false;
    const name=foldName68(member.display_name);
    return terms.every(term=>name.includes(term));
  }).sort((a,b)=>{
    // Keep organizer easy to find without pretending this is a friend ranking.
    if(a.role!==b.role)return a.role==='Organizer'?-1:1;
    return a.display_name.localeCompare(b.display_name,undefined,{sensitivity:'base'})||
      a.user_id.localeCompare(b.user_id);
  });
}
