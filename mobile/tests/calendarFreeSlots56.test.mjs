import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarFreeSlots56,slotHasConflict56} from '../calendarFreeSlots56.ts';
import {calendarCreateDraft55} from '../calendarCreate55.ts';
import {localDayKey} from '../activityMapCalendar46.ts';
import {validateActivityDraft} from '../organizerValidation.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const calendar=read('../MyCalendarPanel46.tsx');
const myEvents=read('../MyEventsPanel.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');
const helper=read('../calendarFreeSlots56.ts');
const now=(day,hour,minute=0)=>new Date(2026,10,day,hour,minute).getTime();
const dayKey=day=>localDayKey(now(day,12));
const activity=(id,day,startHour,endHour,status='ACTIVE')=>({
  id,status,start_at:new Date(2026,10,day,startHour).toISOString(),
  end_at:new Date(2026,10,day,endHour).toISOString(),
});
const entry=(activity,kind='joined')=>({activity,kind});

test('v56 suggests distinct two-hour morning afternoon evening ActivityMap gaps',()=>{
  const result=calendarFreeSlots56([],dayKey(20),now(18,12));
  assert.deepEqual(result.map(item=>item.period),['Morning','Afternoon','Evening']);
  assert.deepEqual(result.map(item=>item.startMinutes),[600,840,1080]);
  assert.deepEqual(result.map(item=>item.label),['10:00–12:00','14:00–16:00','18:00–20:00']);
  for(const slot of result)assert.equal(Date.parse(slot.endAt)-Date.parse(slot.startAt),7200000);
});

test('v56 respects actual joined activity overlap, even partial overlap',()=>{
  const booked=entry(activity('one',20,9,12));
  const choices=calendarFreeSlots56([booked],dayKey(20),now(18,12));
  assert.equal(choices.some(item=>item.period==='Morning'),false);
  assert.deepEqual(choices.map(item=>item.startMinutes),[840,1080]);
});

test('v56 back-to-back is free: end at 14:00 permits a 14:00 start',()=>{
  const booked=entry(activity('one',20,12,14),'organized');
  const choices=calendarFreeSlots56([booked],dayKey(20),now(18,12));
  assert.ok(choices.some(item=>item.startMinutes===840));
  assert.equal(slotHasConflict56(14,16,[{start:12,end:14}]),false);
  assert.equal(slotHasConflict56(13,15,[{start:12,end:14}]),true);
});

test('v56 Saved ★ is tentative, never a confirmed booking',()=>{
  const row=entry(activity('tentative',20,9,19),'saved');
  const choices=calendarFreeSlots56([row],dayKey(20),now(18,12));
  assert.deepEqual(choices.map(item=>item.startMinutes),[600,840,1080]);
});

test('v56 completed and cancelled rows cannot block suggested free time',()=>{
  const entries=[entry(activity('past',20,8,20,'COMPLETED')),
    entry(activity('cancelled',20,8,20,'CANCELLED'),'organized')];
  assert.equal(calendarFreeSlots56(entries,dayKey(20),now(18,12)).length,3);
});

test('v56 organizer event is a real booking and blocks matching windows',()=>{
  const booked=entry(activity('own',20,8,22),'organized');
  assert.deepEqual(calendarFreeSlots56([booked],dayKey(20),now(18,12)),[]);
});

test('v56 crossing midnight blocks next morning until actual event end',()=>{
  const overnight={id:'overnight',status:'ACTIVE',
    start_at:new Date(2026,10,19,22).toISOString(),
    end_at:new Date(2026,10,20,10).toISOString()};
  const choices=calendarFreeSlots56([entry(overnight)],dayKey(20),now(18,12));
  assert.ok(choices.some(item=>item.startMinutes===600));
  assert.ok(!choices.some(item=>item.startMinutes<600));
});

test('v56 slot finishing at confirmed start is free, even without overlap gap',()=>{
  const booked=entry(activity('evening',20,12,20));
  const choices=calendarFreeSlots56([booked],dayKey(20),now(18,12));
  assert.ok(choices.some(item=>item.startMinutes===600));
  assert.ok(choices.some(item=>item.startMinutes===1200));
});

test('v56 today never suggests a slot starting within the ten-minute buffer',()=>{
  const today=dayKey(18);
  const slots=calendarFreeSlots56([],today,now(18,16,52));
  assert.ok(slots.length>0);
  assert.ok(slots.every(item=>Date.parse(item.startAt)>now(18,17,2)));
  assert.ok(slots.every(item=>item.startMinutes>=1050));
});

test('v56 invalid or past dates get no suggestion; distant dates do',()=>{
  const today=now(18,12);
  for(const input of ['not-a-day','2026-02-30','2026-11-17']){
    assert.deepEqual(calendarFreeSlots56([],input,today),[],input);
  }
  assert.equal(calendarFreeSlots56([],'2026-12-25',today).length,3);
  assert.deepEqual(calendarFreeSlots56([],dayKey(20),NaN),[]);
});

test('v56 candidate slots are 30-minute aligned in 08:00–20:00 window',()=>{
  const choices=calendarFreeSlots56([],dayKey(21),now(18,12));
  for(const slot of choices){
    assert.equal(slot.startMinutes%30,0);
    assert.ok(slot.startMinutes>=480&&slot.startMinutes<=1200);
    assert.ok(slot.endMinutes<=1320);
  }
});

test('v56 selected afternoon time replaces v55 default 17:00 exactly',()=>{
  const prepared=calendarCreateDraft55(dayKey(20),now(18,12),14*60);
  assert.ok(prepared);
  assert.equal(new Date(prepared.startAt).getHours(),14);
  assert.equal(new Date(prepared.endAt).getHours(),16);
  assert.equal(Date.parse(prepared.draft.checkInOpensAt),Date.parse(prepared.startAt)-15*60000);
  const body=validateActivityDraft({...prepared.draft,title:'Study meeting',locationName:'Sejong'},null,now(18,12));
  assert.equal(Date.parse(body.start_at),Date.parse(prepared.startAt));
});

test('v56 rejects invalid explicit slots and does not silently substitute 17:00',()=>{
  const key=dayKey(20),current=now(18,12);
  for(const minutes of [NaN,Infinity,-30,0,479,481,601,1201,10000]){
    assert.equal(calendarCreateDraft55(key,current,minutes),null,String(minutes));
  }
  assert.equal(new Date(calendarCreateDraft55(dayKey(18),now(18,16),9*60).startAt).getHours(),9);
});

test('v56 keeps original v55 default shortcut when no time chosen',()=>{
  const initial=calendarCreateDraft55(dayKey(20),now(18,12));
  assert.equal(new Date(initial.startAt).getHours(),17);
  assert.equal(initial.draft.title,'');
});

test('v56 opens selected start from My Calendar in either Month or Week view',()=>{
  assert.ok(calendar.includes('calendarFreeSlots56(entries,selectedKey,now)'));
  assert.ok(calendar.includes('freeSlots56.map(slot=>'));
  assert.ok(calendar.includes('onPress={()=>onCreateOnDay(selectedKey,slot.startMinutes)}'));
  assert.ok(calendar.includes('Create event'));
  assert.ok(calendar.includes("viewMode==='month'"));
  assert.ok(calendar.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(calendar.includes("dayMode==='timeline'"));
});

test('v56 waits until organized activities have been loaded to suggest free time',()=>{
  assert.ok(calendar.includes('const freeSlots56=schedulesReady?'));
  assert.ok(calendar.includes('Loading your organized schedule'));
  assert.ok(calendar.includes('Saved ★ plans and other calendars do not block time.'));
  assert.ok(myEvents.includes('schedulesReady={calendarSchedulesReady}'));
  assert.ok(app.includes('calendarSchedulesReady={calendarOrganizedFor===userId}'));
});

test('v56 propagates exact selected start through account-scoped intent to wizard',()=>{
  assert.ok(myEvents.includes('onCreateCalendarEvent?: (dayKey:string,startMinutes?:number) => void'));
  assert.ok(app.includes('onCreateCalendarEvent={(dayKey,startMinutes) => {'));
  assert.ok(app.includes('calendarCreateDraft55(dayKey,Date.now(),startMinutes)'));
  assert.ok(app.includes('...(startMinutes===undefined?{}:{startMinutes})'));
  assert.ok(organizer.includes('calendarCreateIntent.startMinutes'));
  assert.ok(organizer.includes('calendarCreateDraft55(selectedDay,Date.now(),chosenStart)'));
  assert.ok(organizer.includes('openEditor(result.draft)'));
});

test('v56 retains v54 draft confirmation, v52 conflict check and v53 preview',()=>{
  assert.ok(organizer.includes('You have an unfinished activity'));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('organizerDraftStore54.clear(accountId).then('));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes('<OrganizerPublicPreview53 draft={draft}'));
});

test('v56 has no new device permissions, external calendar lookup or fake booking',()=>{
  for(const forbidden of ['fetch(', 'SecureStore','expo-calendar','expo-location',
    'request<','/me/organized','Google_Calendar','setItemAsync','Linking'])
    assert.equal(helper.includes(forbidden),false,forbidden);
});
