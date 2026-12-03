import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarCreateDraft55,calendarCreateAvailability55} from '../calendarCreate55.ts';
import {dateTimeParts} from '../timeUI.ts';
import {localDayKey} from '../activityMapCalendar46.ts';
import {validateActivityDraft} from '../organizerValidation.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx'),calendar=read('../MyCalendarPanel46.tsx');
const myEvents=read('../MyEventsPanel.tsx'),organizer=read('../OrganizerPanel.tsx');
const helper=read('../calendarCreate55.ts');
const now=(d,h,m=0)=>new Date(2026,10,d,h,m).getTime();
const key=d=>localDayKey(d);

test('v55 future day opens a complete unpublished draft at 17:00 local time',()=>{
  const result=calendarCreateDraft55(key(now(20,12)),now(18,12));
  assert.ok(result);
  assert.equal(result.selectedDay,key(now(20,12)));
  const start=new Date(result.startAt),end=new Date(result.endAt);
  assert.equal(start.getHours(),17);
  assert.equal(start.getMinutes(),0);
  assert.equal(end.getTime()-start.getTime(),2*3600000);
  assert.equal(result.draft.title,'');
  assert.equal(result.draft.locationName,'');
  assert.equal(result.draft.startAt,result.startAt);
  assert.equal(result.draft.endAt,result.endAt);
});

test('v55 today before 16:50 uses 17:00; near 17:00 rounds up by half hour',()=>{
  const day=key(now(18,12));
  const early=calendarCreateDraft55(day,now(18,16,20));
  assert.equal(new Date(early.startAt).getHours(),17);
  assert.equal(new Date(early.startAt).getMinutes(),0);
  const late=calendarCreateDraft55(day,now(18,16,56));
  assert.equal(new Date(late.startAt).getHours(),17);
  assert.equal(new Date(late.startAt).getMinutes(),30);
});

test('v55 later today uses the next 30-minute slot, not a past default',()=>{
  const instant=now(18,20,6);
  const result=calendarCreateDraft55(key(instant),instant);
  assert.ok(result);
  assert.equal(new Date(result.startAt).getHours(),20);
  assert.equal(new Date(result.startAt).getMinutes(),30);
  assert.ok(Date.parse(result.startAt)>=instant+10*60_000);
});

test('v55 near midnight never moves a request silently to tomorrow',()=>{
  const instant=now(18,23,56);
  const day=key(instant);
  const result=calendarCreateDraft55(day,instant);
  assert.equal(result.selectedDay,day);
  assert.equal(localDayKey(new Date(result.startAt)),day);
  assert.equal(new Date(result.startAt).getHours(),17);
  assert.equal(calendarCreateAvailability55(day,instant).enabled,true);
});

test('v55 rejects malformed day and impossible February 30',()=>{
  const at=now(18,12);
  for(const day of ['2026-02-30','nonsense','2026-13-01','2026-11-99']){
    assert.equal(calendarCreateDraft55(day,at),null,day);
    assert.equal(calendarCreateAvailability55(day,at).enabled,false,day);
  }
});

test('v55 past and distant days open a draft at 17:00',()=>{
  const at=now(18,12);
  for(const day of [key(now(17,12)),key(now(30,17)),key(now(90,12))]){
    const result=calendarCreateDraft55(day,at);
    assert.equal(result.selectedDay,day);
    assert.equal(new Date(result.startAt).getHours(),17);
    assert.equal(calendarCreateAvailability55(day,at).enabled,true);
  }
});

test('v55 local picker values and check-in defaults follow prepared schedule',()=>{
  const result=calendarCreateDraft55(key(now(19,12)),now(18,12));
  const start=Date.parse(result.startAt);
  assert.equal(Date.parse(result.draft.checkInOpensAt),start-15*60_000);
  assert.equal(Date.parse(result.draft.checkInClosesAt),start+30*60_000);
  assert.equal(dateTimeParts(result.draft.startAt).date,
    dateTimeParts(new Date(now(19,17)).toISOString()).date);
  assert.equal(dateTimeParts(result.draft.startAt).time,'17:00');
  assert.equal(result.draft.attendanceEnabled,false);
});

test('v55 prepared draft is valid under existing real publish rules after required text is filled',()=>{
  const at=now(18,12);
  const result=calendarCreateDraft55(key(now(20,12)),at);
  const filled={...result.draft,title:'City walk',locationName:'Campus entrance'};
  const payload=validateActivityDraft(filled,null,at);
  assert.equal(payload.title,'City walk');
  assert.equal(payload.location_name,'Campus entrance');
  assert.equal(Date.parse(payload.start_at),Date.parse(filled.startAt));
  assert.equal(Date.parse(payload.end_at),Date.parse(filled.endAt));
});

test('v55 invalid now cannot generate a fake date or time',()=>{
  assert.equal(calendarCreateDraft55('2026-11-20',Number.NaN),null);
  assert.equal(calendarCreateDraft55('2026-11-20',Infinity),null);
  assert.equal(calendarCreateAvailability55('invalid',now(18,12)).enabled,false);
});

test('v55 never mutates calendar, stored sessions or server data',()=>{
  for(const disallowed of ['fetch(', 'request<','SecureStore','setItemAsync',
    'deleteItemAsync','/activities','expo-location','expo-calendar']){
    assert.ok(!helper.includes(disallowed),disallowed);
  }
  assert.ok(calendar.includes('onPress={()=>onCreateOnDay(selectedKey)}'));
  assert.ok(calendar.includes('disabled={!createAvailability.enabled}'));
  assert.ok(calendar.includes('accessibilityHint={createAvailability.reason}'));
});

test('v55 calendar control is shared across month, week, cards and timeline views',()=>{
  assert.ok(calendar.includes("viewMode==='month'"));
  assert.ok(calendar.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(calendar.includes('DayTimelinePanel51'));
  assert.ok(calendar.includes('dayMode===\'cards\''));
  assert.ok(calendar.includes('calendarCreateAvailability55(selectedKey,now)'));
  assert.ok(calendar.includes('onCreateOnDay?:(dayKey:string,startMinutes?:number)=>void'));
  assert.ok(calendar.includes('Create event'));
});

test('v55 My Events to App to Organize flow is account-scoped and one shot',()=>{
  assert.ok(myEvents.includes('onCreateCalendarEvent?: (dayKey:string,startMinutes?:number) => void'));
  assert.ok(myEvents.includes('onCreateOnDay={onCreateCalendarEvent}'));
  assert.ok(app.includes('onCreateCalendarEvent={(dayKey,startMinutes) => {'));
  assert.ok(app.includes('calendarCreateDraft55(dayKey,Date.now())'));
  assert.ok(app.includes("setScreen('organize')"));
  assert.ok(app.includes('accountId:userId,dayKey,requestId:++calendarCreateSequence55.current'));
  assert.ok(app.includes('calendarCreateIntent={calendarCreateIntent55?.accountId===userId?calendarCreateIntent55:null}'));
  assert.ok(app.includes('onCalendarCreateHandled={()=>setCalendarCreateIntent55(null)}'));
  assert.ok(app.includes('setCalendarCreateIntent55(null);'));
});

test('v55 wizard waits for encrypted draft load, never silently overwrites an existing draft',()=>{
  assert.ok(organizer.includes('if(!draftStorageReady||!calendarCreateIntent||'));
  assert.ok(organizer.includes('calendarCreateHandledRef55.current=calendarCreateIntent.requestId'));
  assert.ok(organizer.includes('if(draft||recoverableDraft)'));
  assert.ok(organizer.includes('You have an unfinished activity'));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('Create on selected day'));
  assert.ok(organizer.includes('organizerDraftStore54.clear(accountId).then('));
  assert.ok(organizer.includes('if(active)openForDay()'));
  assert.ok(organizer.includes('openEditor(result.draft)'));
  assert.ok(organizer.includes('onCalendarCreateHandled?.()'));
});

test('v55 accepts changed clock before opening, but does not publish or bypass v52',()=>{
  assert.ok(organizer.includes('calendarCreateDraft55(selectedDay,Date.now())'));
  assert.ok(organizer.includes("Date no longer available"));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes('Acknowledge schedule warning'));
  assert.ok(organizer.includes('<OrganizerPublicPreview53 draft={draft}'));
  assert.ok(organizer.includes('await organizerDraftStore54.clear(accountId)'));
});

test('v55 never inserts any new third party calendar app or device permission',()=>{
  assert.ok(!helper.includes('Linking'));
  assert.ok(!calendar.includes('expo-calendar'));
  assert.ok(!app.includes("import CalendarCreate55 from 'expo"));
});
