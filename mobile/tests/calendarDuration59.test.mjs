import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries,localDayKey} from '../activityMapCalendar46.ts';
import {calendarCreateDraft55} from '../calendarCreate55.ts';
import {calendarDurationChoices59,CALENDAR_DURATIONS59,isCalendarDuration59}
  from '../calendarDuration59.ts';
import {buildCalendarHourGrid58} from '../hourGridModel58.ts';
import {validateActivityDraft} from '../organizerValidation.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../calendarDuration59.ts');
const gridHelper=read('../hourGridModel58.ts');
const grid=read('../CalendarHourGrid58.tsx');
const panel=read('../DayTimelinePanel51.tsx');
const calendar=read('../MyCalendarPanel46.tsx');
const myEvents=read('../MyEventsPanel.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');

const now=(day,hour=12,minute=0)=>new Date(2026,10,day,hour,minute).getTime();
const key=day=>localDayKey(now(day));
const activity=(id,day,from,to,status='ACTIVE')=>({
  id,title:id,location_name:'Sejong',status,
  start_at:new Date(2026,10,day,Math.floor(from),Math.round((from%1)*60)).toISOString(),
  end_at:new Date(2026,10,day,Math.floor(to),Math.round((to%1)*60)).toISOString(),
});
const entries=(joined=[],organized=[],saved=[])=>
  calendarEntries(joined,organized,saved);
const choices=(duration,rows=[],day=20,clock=now(18))=>
  calendarDurationChoices59(entries(rows),key(day),clock,duration);
const starts=items=>items.map(choice=>choice.startMinutes);
const gridAt=(model,minutes)=>model.rows.flatMap(r=>r.cells)
  .find(cell=>cell.minutes===minutes);

test('v59 exposes only six supported durations, smallest 30 and largest 240',()=>{
  assert.deepEqual(CALENDAR_DURATIONS59.map(d=>d.minutes),
    [30,60,90,120,180,240]);
  for(const duration of [30,60,90,120,180,240])
    assert.equal(isCalendarDuration59(duration),true);
  for(const bad of [0,15,45,75,121,241,300,-30,1.5,NaN,Infinity])
    assert.equal(isCalendarDuration59(bad),false,String(bad));
});

test('v59 full free day has exact valid half-hour start counts for every duration',()=>{
  for(const [duration,count] of [[30,28],[60,27],[90,26],
    [120,25],[180,23],[240,21]]){
    const all=choices(duration);
    assert.equal(all.length,count,String(duration));
    assert.equal(all[0].timeLabel,'08:00–'+
      new Date(now(20,8)+duration*60000).toTimeString().slice(0,5));
    assert.equal(all.at(-1).startMinutes,1320-duration);
    assert.equal(Date.parse(all.at(-1).endAt),
      new Date(2026,10,20,22).getTime());
  }
});

test('v59 30-minute event can begin at 21:30 and ends at 22:00',()=>{
  const small=choices(30);
  assert.equal(small.at(-1).timeLabel,'21:30–22:00');
  const prepared=calendarCreateDraft55(key(20),now(18),1290,30);
  assert.ok(prepared);
  assert.equal(Date.parse(prepared.endAt),new Date(2026,10,20,22).getTime());
  assert.equal(calendarCreateDraft55(key(20),now(18),1320,30),null);
});

test('v59 4-hour event can begin at 18:00 but not 18:30',()=>{
  assert.equal(choices(240).at(-1).timeLabel,'18:00–22:00');
  assert.ok(calendarCreateDraft55(key(20),now(18),1080,240));
  assert.equal(calendarCreateDraft55(key(20),now(18),1110,240),null);
});

test('v59 duration validation cannot be bypassed with invalid explicit requests',()=>{
  const clock=now(18);
  for(const invalid of [0,10,29,45,61,150,241,300,NaN,Infinity]){
    assert.equal(calendarCreateDraft55(key(20),clock,600,invalid),null,String(invalid));
    assert.deepEqual(choices(invalid),[]);
  }
  assert.equal(calendarCreateDraft55(key(20),clock,undefined,30),null);
  assert.equal(calendarCreateDraft55(key(20),clock,605,30),null);
  assert.equal(calendarCreateDraft55(key(20),clock,450,30),null);
});

test('v59 old v55/v56 two-hour default remains 17:00 and 120 minutes',()=>{
  const oldDefault=calendarCreateDraft55(key(20),now(18));
  assert.ok(oldDefault);
  assert.equal(new Date(oldDefault.startAt).getHours(),17);
  assert.equal(Date.parse(oldDefault.endAt)-Date.parse(oldDefault.startAt),7200000);
  assert.equal(calendarCreateDraft55(key(20),now(18),1230),null);
  assert.equal(calendarCreateDraft55(key(20),now(18),1200).endAt,
    calendarCreateDraft55(key(20),now(18),1200,120).endAt);
});

test('v59 correct free window depends on duration, not fixed two-hour gaps',()=>{
  const rows=[activity('class',20,9,11),activity('lecture',20,12,20)];
  const short=choices(30,rows);
  assert.ok(starts(short).includes(690));
  assert.ok(starts(short).includes(660));
  assert.equal(starts(short).includes(600),false);
  assert.equal(choices(120,rows).length,1);
  assert.equal(choices(120,rows)[0].startMinutes,1200);
});

test('v59 adjacent booked events are half-open: meeting can end at booking start',()=>{
  const rows=[activity('class',20,12,14)];
  assert.ok(starts(choices(60,rows)).includes(660));
  assert.ok(starts(choices(60,rows)).includes(840));
  assert.equal(starts(choices(180,rows)).includes(600),false);
});

test('v59 partial half-hour overlaps block the whole interval',()=>{
  const partial=[activity('short',20,10.25,10.75)];
  assert.equal(starts(choices(30,partial)).includes(600),false);
  assert.equal(starts(choices(30,partial)).includes(630),false);
  assert.equal(starts(choices(30,partial)).includes(660),true);
});

test('v59 saved tentative activities never block choices',()=>{
  const saved=[activity('star',20,8,22)];
  const rows=entries([],[],saved);
  for(const duration of [30,60,90,120,180,240])
    assert.equal(calendarDurationChoices59(rows,key(20),now(18),duration).length,
      29-duration/30);
});

test('v59 only active joined and organized schedules block choices',()=>{
  const rows=entries(
    [activity('joined',20,9,10),activity('cancel',20,12,18,'CANCELLED')],
    [activity('organizer',20,10,11),activity('done',20,12,18,'COMPLETED')]);
  const all=calendarDurationChoices59(rows,key(20),now(18),60);
  assert.equal(starts(all).includes(540),false);
  assert.equal(starts(all).includes(600),false);
  assert.equal(starts(all).includes(660),true);
  assert.equal(starts(all).includes(780),true);
});

test('v59 next-day overnight booking blocks the first part of the grid',()=>{
  const overnight={id:'overnight',status:'ACTIVE',
    start_at:new Date(2026,10,19,23).toISOString(),
    end_at:new Date(2026,10,20,10,15).toISOString()};
  const all=choices(30,[overnight]);
  assert.equal(all[0].timeLabel,'10:30–11:00');
  assert.equal(starts(all).includes(600),false);
});

test('v59 past and outside strict 14-day publishing horizon cannot create',()=>{
  assert.deepEqual(choices(30,[],17,now(18)),[]);
  assert.deepEqual(choices(240,[],17,now(18)),[]);
  assert.deepEqual(choices(60,[],30,now(15,12)),[]);
  assert.deepEqual(choices(90,[],20,NaN),[]);
  assert.deepEqual(calendarDurationChoices59([], '2026-02-30',now(18),60),[]);
});

test('v59 today obeys ten-minute buffer even for shortest duration',()=>{
  const short=choices(30,[],18,now(18,20,6));
  assert.equal(short[0].startMinutes,1230);
  assert.ok(short.every(item=>Date.parse(item.startAt)>now(18,20,16)));
  assert.ok(choices(240,[],18,now(18,20,6)).length===0);
});

test('v59 grid displays 08-22 and 30-minute starts through the last evening half-hour',()=>{
  const view=buildCalendarHourGrid58([],key(20),now(18),30);
  assert.equal(view.rows.length,14);
  assert.equal(view.choices.length,28);
  assert.equal(gridAt(view,1290).status,'available');
  assert.equal(gridAt(view,1290).choice.timeLabel,'21:30–22:00');
  assert.equal(gridAt(view,1290).minutes,1290);
});

test('v59 grid removes starts that cannot fit selected 3-hour duration',()=>{
  const view=buildCalendarHourGrid58([],key(20),now(18),180);
  assert.equal(view.choices.length,23);
  assert.equal(gridAt(view,1080).status,'available');
  assert.equal(gridAt(view,1110).status,'available');
  assert.equal(gridAt(view,1140).status,'available');
  assert.equal(gridAt(view,1170).status,'end-only');
});

test('v59 grid allows one-hour start in gap that was too short for v58',()=>{
  const e=entries([activity('a',20,9,11),activity('b',20,12,22)]);
  const short=buildCalendarHourGrid58(e,key(20),now(18),60);
  const old=buildCalendarHourGrid58(e,key(20),now(18));
  assert.equal(gridAt(short,660).status,'available');
  assert.equal(gridAt(old,660).status,'short');
  assert.equal(gridAt(short,690).status,'short');
});

test('v59 grid rejects unknown duration instead of claiming free time',()=>{
  for(const duration of [0,15,45,999,NaN,Infinity])
    assert.deepEqual(buildCalendarHourGrid58([],key(20),now(18),duration),
      {rows:[],choices:[]});
});

test('v59 variable duration remains a valid unpublished FastAPI payload',()=>{
  for(const duration of [30,60,90,120,180,240]){
    const ready=calendarCreateDraft55(key(20),now(18),600,duration);
    assert.ok(ready,String(duration));
    const draft={...ready.draft,title:'Meet-up',locationName:'Student center'};
    const payload=validateActivityDraft(draft,null,now(18));
    assert.equal(Date.parse(payload.end_at)-Date.parse(payload.start_at),duration*60000);
    assert.equal(Date.parse(draft.checkInOpensAt),Date.parse(draft.startAt)-900000);
    assert.equal(Date.parse(draft.checkInClosesAt),Date.parse(draft.startAt)+1800000);
  }
});

test('v59 UI offers accessible duration chips and highlights chosen number of cells',()=>{
  assert.ok(grid.includes('CALENDAR_DURATIONS59.map(option=>'));
  assert.ok(grid.includes('setDurationMinutes(option.minutes)'));
  assert.ok(grid.includes('setSelectedStart(null)'));
  assert.ok(grid.includes('durationMinutes/30'));
  assert.ok(grid.includes('cell.minutes<chosen.startMinutes+durationMinutes'));
  assert.ok(grid.includes('onCreateWithDuration59?.(chosen.startMinutes,durationMinutes)'));
  assert.ok(grid.includes('Duration ${option.label}'));
  assert.ok(grid.includes('accessibilityState={{selected:durationMinutes===option.minutes}}'));
});

test('v59 rechecks chosen duration at confirm instead of trusting old preview',()=>{
  assert.ok(grid.includes('buildCalendarHourGrid58(entries,dayKey,Date.now(),durationMinutes)'));
  assert.ok(grid.includes('setExpired(true)'));
  assert.ok(grid.includes('if(durationMinutes===120)onCreateAt?.(chosen.startMinutes)'));
  assert.ok(grid.includes('const interactive=schedulesReady&&!!onCreateAt'));
});

test('v59 new duration reaches exact organizer intent through authenticated navigation',()=>{
  assert.ok(panel.includes('onCreateWithDuration59={onCreateWithDuration59}'));
  assert.ok(calendar.includes('onCreateWithDuration59(selectedKey,minutes,durationMinutes)'));
  assert.ok(myEvents.includes('onCreateWithDuration59={onCreateCalendarDuration59}'));
  assert.ok(app.includes('onCreateCalendarDuration59={(dayKey,startMinutes,durationMinutes)=>'));
  assert.ok(app.includes('dayKey,Date.now(),startMinutes,durationMinutes'));
  assert.ok(app.includes('calendarOrganizedFor!==userId'));
  assert.ok(app.includes('startMinutes,durationMinutes,'));
  assert.ok(organizer.includes('calendarCreateIntent.durationMinutes'));
  assert.ok(organizer.includes('calendarCreateDraft55(selectedDay,Date.now(),chosenStart,chosenDuration)'));
  assert.ok(organizer.includes('openEditor(result.draft)'));
});

test('v59 retains previous drafts and conflict acknowledgment before publishing',()=>{
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('organizerDraftStore54.clear(accountId).then('));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes('Acknowledge schedule warning'));
});

test('v59 helpers do not introduce new APIs, native permissions or background processes',()=>{
  for(const source of [helper,gridHelper]){
    for(const forbidden of ['fetch(', 'request<','SecureStore','setItemAsync',
      'expo-calendar','expo-location','expo-notifications','setInterval(',
      'setTimeout(','Linking']){
      assert.equal(source.includes(forbidden),false,forbidden);
    }
  }
});
