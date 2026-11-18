import type {CalendarEntry} from './activityMapCalendar46.ts';
import type {MyEventActivity} from './myEvents.ts';

const CHAT_GRACE_MS64=20*60*60_000;
type ChatActivity64=Pick<MyEventActivity,'start_at'|'end_at'|'status'>;
type CalendarKind64=CalendarEntry<MyEventActivity>['kind'];

/**
 * Pure presentation guard only. Chat authorization is ALWAYS determined by
 * the existing authenticated /activities/{id}/chat-access endpoint.
 * The caller must supply account-verified joined/organized calendar entries;
 * Saved ★ never grants membership or opens a conversation.
 */
export function calendarChatEligible64(
  kind:CalendarKind64,activity:ChatActivity64|null|undefined,now:number,
):boolean{
  if((kind!=='joined'&&kind!=='organized')||!activity||
    activity.status!=='ACTIVE'||!Number.isFinite(now))return false;
  const start=Date.parse(activity.start_at);
  const end=Date.parse(activity.end_at);
  return Number.isFinite(start)&&Number.isFinite(end)&&end>start&&
    now<end+CHAT_GRACE_MS64;
}
