import type {InvitationDirection80} from './invitationFilter80.ts';
import type {InvitationSort82,InvitationWindow82} from './invitationSchedule82.ts';

export type CompactInvitationSummary84={count:number;summary:string};

/** Shows the current local filters even when the controls are folded away. */
export function compactInvitationSummary84(
  query:string,direction:InvitationDirection80,sort:InvitationSort82,window:InvitationWindow82,
):CompactInvitationSummary84{
  const parts:string[]=[];
  const term=typeof query==='string'&&query.length<=80
    ?query.replace(/\s+/g,' ').trim(): '';
  if(term)parts.push('Search: '+(term.length>26?term.slice(0,25)+'…':term));
  if(direction==='received')parts.push('Received');
  else if(direction==='sent')parts.push('Sent');
  if(sort==='event-soonest')parts.push('Event date');
  if(window==='upcoming')parts.push('Upcoming only');
  return {count:parts.length,summary:parts.length?parts.join(' · '):'All invitations'};
}
