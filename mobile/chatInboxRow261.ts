/** v261: compact, local-only metadata for Direct inbox rows.
 * Chat access, unread counts, previews and timestamps come from existing
 * authorized inbox records. Never infer presence, stories or read receipts.
 */
const months261=['Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec'] as const;
const weekdays261=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] as const;
const two261=(value:number)=>String(value).padStart(2,'0');

/** Calendar-day comparison uses the phone's local time, not raw 24-hour age. */
export function compactInboxTime261(
  value:string|null|undefined,nowMillis:number=Date.now(),
):string{
  if(typeof value!=='string'||!value.trim()||!Number.isFinite(nowMillis))return '';
  const time=new Date(value);
  if(!Number.isFinite(time.getTime()))return '';
  const now=new Date(nowMillis);
  const calendarDay=(d:Date)=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
  const days=(calendarDay(now)-calendarDay(time))/86400000;
  if(days===0)return two261(time.getHours())+':'+two261(time.getMinutes());
  if(days===1)return 'Yesterday';
  if(days>1&&days<7)return weekdays261[time.getDay()];
  const short=months261[time.getMonth()]+' '+time.getDate();
  return time.getFullYear()===now.getFullYear()
    ?short:short+', '+String(time.getFullYear()).slice(-2);
}

/** Array.from respects surrogate pairs (e.g. emoji) unlike charAt(0). */
export function chatAvatarInitial261(title:string):string{
  if(typeof title!=='string')return '•';
  return (Array.from(title.trim())[0]??'•').toLocaleUpperCase();
}
