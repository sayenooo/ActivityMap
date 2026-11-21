import type {CalendarEntry} from './activityMapCalendar46.ts';
import type {MyEventActivity} from './myEvents.ts';
import {chatWindowOpen119} from './chatWindow119.ts';

type ChatActivity64=Pick<MyEventActivity,'start_at'|'end_at'|'status'|'cancelled_at'>;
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
  if(kind!=='joined'&&kind!=='organized')return false;
  return chatWindowOpen119(activity,now);
}
