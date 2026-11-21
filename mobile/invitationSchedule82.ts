import type {DirectMessage} from './directMessages.ts';
import type {ChatInvitation78} from './invitationBrowse78.ts';
import {invitationCardDetails81} from './invitationCard81.ts';

export type InvitationSort82='recent'|'event-soonest';
export type InvitationWindow82='all'|'upcoming';

const MONTHS82=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/**
 * The invitation includes the sender's formatted local wall-clock time,
 * not the original ISO instant or timezone. Never call this a verified
 * event schedule or an authoritative open/closed registration status.
 * This strict parser supports the en-GB displayEventTime() format only.
 */
export function invitationStartHint82(when:unknown):number|null{
  if(typeof when!=='string')return null;
  const match=/^([1-9]|[12]\d|3[01]) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}), ([01]\d|2[0-3]):([0-5]\d)$/.exec(when);
  if(!match)return null;
  const day=Number(match[1]),month=MONTHS82.indexOf(match[2]),year=Number(match[3]);
  const hour=Number(match[4]),minute=Number(match[5]);
  if(year<1970||year>9999||month<0)return null;
  const date=new Date(year,month,day,hour,minute,0,0);
  if(date.getFullYear()!==year||date.getMonth()!==month||
    date.getDate()!==day||date.getHours()!==hour||
    date.getMinutes()!==minute)return null;
  const value=date.getTime();
  return Number.isFinite(value)?value:null;
}

/**
 * Input is the already bounded, authenticated, v80-filtered chat list.
 * The v79 pager reverses its input: recent mode preserves old ascending
 * sentAt order; event mode returns descending event-start hints so the
 * visible pages show nearest scheduled dates first. Unknown dates last.
 * Upcoming is only a device-local, sender-text hint, never a booking.
 */
export function organizeChatInvitations82(
  cards:readonly ChatInvitation78[],
  messages:ReadonlyMap<string,DirectMessage>,
  sort:InvitationSort82,
  window:InvitationWindow82,
  now:number,
):ChatInvitation78[]{
  if(!Array.isArray(cards)||cards.length>100||!(messages instanceof Map)||
    messages.size>100||!Number.isFinite(now)||
    (sort!=='recent'&&sort!=='event-soonest')||
    (window!=='all'&&window!=='upcoming'))return [];
  const items=cards.map(card=>{
    const details=invitationCardDetails81(card,messages.get(card.id));
    const start=invitationStartHint82(details?.when);
    return {card,start,valid:details!==null};
  }).filter(item=>item.valid&&
    (window==='all'||(item.start!==null&&item.start>=now)));
  if(sort==='recent')return items.map(item=>item.card);
  items.sort((a,b)=>{
    if(a.start===null&&b.start!==null)return -1;
    if(a.start!==null&&b.start===null)return 1;
    if(a.start!==null&&b.start!==null&&a.start!==b.start)return b.start-a.start;
    return Date.parse(a.card.sentAt)-Date.parse(b.card.sentAt)||
      a.card.id.localeCompare(b.card.id);
  });
  return items.map(item=>item.card);
}

/** UI label is deliberately a hint based on shared text, not event availability. */
export function invitationTimeHint82(when:unknown,now:number):
  'Upcoming date'|'Past date'|'Unverified date'{
  const start=invitationStartHint82(when);
  if(start===null||!Number.isFinite(now))return 'Unverified date';
  return start>=now?'Upcoming date':'Past date';
}
