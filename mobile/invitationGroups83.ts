import type {DirectMessage} from './directMessages.ts';
import type {ChatInvitation78} from './invitationBrowse78.ts';
import {invitationCardDetails81} from './invitationCard81.ts';
import {invitationStartHint82} from './invitationSchedule82.ts';

export type InvitationGroup83='today'|'week'|'later'|'older';
export type InvitationGroupFilter83='all'|InvitationGroup83;
export type InvitationGroupCount83={id:InvitationGroupFilter83;count:number;label:string};
export type InvitationGroups83={
  rows:ChatInvitation78[];
  counts:InvitationGroupCount83[];
  selected:InvitationGroupFilter83;
};

/**
 * Groups concern the sender-formatted event date as interpreted on this
 * device, NOT an authoritative schedule, active event, or RSVP.
 * Date buckets use local calendar midnights, never 24h/7d UTC arithmetic.
 */
export function invitationGroupForStart83(start:number|null,now:number):InvitationGroup83{
  if(start===null||!Number.isFinite(start)||!Number.isFinite(now))return 'older';
  if(start<now)return 'older';
  const current=new Date(now);
  const today=new Date(current.getFullYear(),current.getMonth(),current.getDate());
  const tomorrow=new Date(today.getFullYear(),today.getMonth(),today.getDate()+1);
  const mondayOffset=(today.getDay()+6)%7;
  const nextMonday=new Date(today.getFullYear(),today.getMonth(),
    today.getDate()-mondayOffset+7);
  if(start<tomorrow.getTime())return 'today';
  if(start<nextMonday.getTime())return 'week';
  return 'later';
}

/**
 * Pure, bounded, account-local grouping of the *already filtered* v82 list.
 * The order of rows within any group is unchanged, preserving v82 sort mode.
 * Past and unparseable shared times are explicitly labeled together.
 */
export function browseInvitationGroups83(
  cards:readonly ChatInvitation78[],
  messages:ReadonlyMap<string,DirectMessage>,
  selected:InvitationGroupFilter83,now:number,
):InvitationGroups83{
  const ids:InvitationGroupFilter83[]=['all','today','week','later','older'];
  const labels=['All','Today','This week','Later','Past / unclear'];
  const empty=():InvitationGroups83=>({
    rows:[],counts:ids.map((id,index)=>({id,label:labels[index],count:0})),selected:'all',
  });
  if(!Array.isArray(cards)||cards.length>100||!(messages instanceof Map)||
    messages.size>100||!Number.isFinite(now)||!ids.includes(selected))return empty();
  const groups=new Map<InvitationGroup83,ChatInvitation78[]>([
    ['today',[]],['week',[]],['later',[]],['older',[]],
  ]);
  for(const card of cards){
    if(!card||typeof card.id!=='string')continue;
    const details=invitationCardDetails81(card,messages.get(card.id));
    if(!details)continue;
    const start=invitationStartHint82(details.when);
    groups.get(invitationGroupForStart83(start,now))?.push(card);
  }
  const count=ids.slice(1).reduce((sum,id)=>
    sum+(groups.get(id as InvitationGroup83)?.length??0),0);
  const counts=ids.map((id,index)=>({
    id,label:labels[index],count:id==='all'?count:groups.get(id as InvitationGroup83)!.length,
  }));
  const rows=selected==='all'?cards.filter(card=>
    [...groups.values()].some(group=>group.some(row=>row.id===card.id))):
    [...(groups.get(selected)??[])];
  return {rows,counts,selected};
}
