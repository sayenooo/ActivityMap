import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries,localDayKey} from '../activityMapCalendar46.ts';
import {buildCalendarHourGrid58} from '../calendarHourGrid58.ts';
import {buildDayTimeline51} from '../calendarDayTimeline51.ts';
import {calendarCreateDraft55} from '../calendarCreate55.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../calendarHourGrid58.ts');
const ui=read('../CalendarHourGrid58.tsx');
const dayPanel=read('../DayTimelinePanel51.tsx');
const calendar=read('../MyCalendarPanel46.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');
const now=(d,h=12,m=0)=>new Date(2026,10,d,h,m).getTime();
const dayKey=d=>localDayKey(now(d));
const activity=(id,day,start,end,overrides={})=>({
  id,title:'Activity '+id,location_name:'Sejong',status:'ACTIVE',
  start_at:new Date(2026,10,day,start).toISOString(),
  end_at:new Date(2026,10,day,end).toISOString(),
  ...overrides,
});
const make=(joined=[],organized=[],saved=[])=>calendarEntries(joined,organized,saved);
const build=(joined=[],organized=[],saved=[],day=20,at=now(18))=>
  buildCalendarHourGrid58(make(joined,organized,saved),dayKey(day),at);
const flatten=model=>model.rows.flatMap(row=>row.cells);
const at= (model,minute)=>flatten(model).find(cell=>cell.minutes===minute);

test('v58 full day has 14 local hourly rows, 28 cells, 25 viable starts',()=>{
  const model=build();
  assert.equal(model.rows.length,14);
  assert.equal(flatten(model).length,28);
  assert.equal(model.choices.length,25);
  assert.deepEqual(model.rows[0].cells.map(c=>c.label),['08:00','08:30']);
  assert.equal(model.rows.at(-1).hourLabel,'21:00');
  assert.deepEqual(model.rows.at(-1).cells.map(c=>c.label),['21:00','21:30']);
});

test('v58 a two-hour start is offered at 20:00 but not 20:30',()=>{
  const model=build();
  assert.equal(at(model,1200).status,'available');
  assert.equal(at(model,1200).choice.timeLabel,'20:00–22:00');
  assert.equal(at(model,1230).status,'end-only');
  assert.equal(at(model,1260).status,'end-only');
  assert.equal(at(model,1290).status,'end-only');
  assert.equal(at(model,1230).choice,null);
});

test('v58 busy event fills each actual occupied half-hour segment',()=>{
  const model=build([activity('gym',20,9,11)]);
  for(const min of [540,570,600,630]){
    assert.equal(at(model,min).status,'busy');
    assert.equal(at(model,min).choice,null);
  }
  assert.equal(at(model,480).status,'short');
  assert.equal(at(model,660).status,'available');
});

test('v58 an interval ending at a booking boundary can still be selected',()=>{
  const model=build([activity('class',20,12,14)]);
  assert.equal(at(model,600).status,'available');
  assert.equal(at(model,600).choice.timeLabel,'10:00–12:00');
  assert.equal(at(model,840).status,'available');
  assert.equal(at(model,840).choice.timeLabel,'14:00–16:00');
});

test('v58 small isolated free segment does not look like a selectable start',()=>{
  const model=build([activity('a',20,9,11),activity('b',20,12,22)]);
  assert.equal(at(model,660).status,'short');
  assert.equal(at(model,690).status,'short');
  assert.equal(at(model,660).choice,null);
  assert.equal(at(model,540).status,'busy');
});

test('v58 tentative saved activity is visible but still permits valid starts',()=>{
  const model=build([],[],[activity('saved',20,9,13)]);
  assert.equal(at(model,540).saved,true);
  assert.equal(at(model,540).status,'available');
  assert.equal(at(model,540).choice.timeLabel,'09:00–11:00');
  assert.equal(at(model,480).saved,false);
});

test('v58 occupied segment wins even when a saved plan overlaps',()=>{
  const model=build([activity('joined',20,10,11)],[],
    [activity('star',20,9,12)]);
  assert.equal(at(model,600).status,'busy');
  assert.equal(at(model,600).saved,true);
  assert.equal(at(model,540).saved,true);
  assert.equal(at(model,540).status,'short');
});

test('v58 only ACTIVE organized and joined events block booked cells',()=>{
  const model=build([
    activity('cancelled',20,8,12,{status:'CANCELLED'}),
    activity('complete',20,8,12,{status:'COMPLETED'}),
  ],[activity('organizer',20,14,16)]);
  assert.equal(at(model,600).status,'available');
  for(const min of [840,870,900,930])assert.equal(at(model,min).status,'busy');
  assert.equal(at(model,960).status,'available');
});

test('v58 overlapping active organizer and joined events do not create false starts',()=>{
  const model=build([activity('a',20,11,13)],
    [activity('b',20,12,14)]);
  for(const min of [660,690,720,750,780,810])
    assert.equal(at(model,min).status,'busy');
  assert.equal(at(model,840).status,'available');
});

test('v58 an overnight event blocks next morning half-hour cells',()=>{
  const overnight={id:'overnight',status:'ACTIVE',
    start_at:new Date(2026,10,19,22,0).toISOString(),
    end_at:new Date(2026,10,20,10,15).toISOString()};
  const model=build([overnight]);
  for(const min of [480,510,540,570,600])assert.equal(at(model,min).status,'busy');
  assert.equal(at(model,630).status,'available');
});

test('v58 today disables past start and the strict ten-minute buffer',()=>{
  const model=build([],[],[],18,now(18,16,56));
  for(const min of [960,990,1020])assert.equal(at(model,min).status,'past');
  assert.equal(at(model,1050).status,'available');
  assert.ok(model.choices.every(item=>item.startMinutes>=1050));
});

test('v58 invalid local days and invalid now produce no misleading grid',()=>{
  for(const key of ['2026-02-30','2026-13-01','bad-day']){
    const model=buildCalendarHourGrid58([],key,now(18));
    assert.deepEqual(model,{rows:[],choices:[]});
  }
  assert.deepEqual(buildCalendarHourGrid58([],dayKey(20),NaN),
    {rows:[],choices:[]});
});

test('v58 past dates and far future have no clickable starts',()=>{
  const past=build([],[],[],17,now(18));
  assert.equal(past.rows.length,14);
  assert.equal(past.choices.length,0);
  const far=buildCalendarHourGrid58([], '2026-12-04',now(18));
  assert.equal(far.rows.length,14);
  assert.equal(far.choices.length,0);
});

test('v58 every enabled start matches the existing secure two-hour draft builder',()=>{
  const model=build([activity('a',20,12,14)]);
  for(const cell of flatten(model)){
    if(!cell.choice)continue;
    assert.equal(cell.status,'available');
    const prepared=calendarCreateDraft55(dayKey(20),now(18),cell.minutes);
    assert.ok(prepared);
    assert.equal(prepared.startAt,cell.choice.startAt);
    assert.equal(prepared.endAt,cell.choice.endAt);
    assert.equal(Date.parse(prepared.endAt)-Date.parse(prepared.startAt),2*3600000);
  }
});

test('v58 timeline derives exact same booking intervals as v51 and v57',()=>{
  const entries=make([activity('a',20,9,11)],[],[activity('star',20,16,17)]);
  const timeline=buildDayTimeline51(entries,dayKey(20));
  const model=buildCalendarHourGrid58(entries,dayKey(20),now(18));
  assert.deepEqual(timeline.rows.filter(r=>r.type==='gap').map(r=>r.timeLabel),
    ['08:00–09:00','11:00–22:00']);
  assert.equal(model.choices.at(0).timeLabel,'11:00–13:00');
  assert.equal(at(model,960).saved,true);
});

test('v58 UI shows grid in real timeline without replacing event details or v57',()=>{
  assert.ok(dayPanel.includes('import CalendarHourGrid58'));
  assert.ok(dayPanel.includes('<CalendarHourGrid58 key={dayKey} entries={entries} dayKey={dayKey}'));
  assert.ok(dayPanel.includes('now={now} schedulesReady={schedulesReady} onCreateAt={onCreateAt}'));
  assert.ok(dayPanel.includes('choices.slice(safePage*6,safePage*6+6).map('));
  assert.ok(dayPanel.includes('onPress={()=>onOpen(row.entry.activity.id)}'));
  assert.ok(calendar.includes('DayTimelinePanel51'));
  assert.ok(calendar.includes("dayMode==='cards'"));
});

test('v58 selection highlights four half-hours and needs a separate Create tap',()=>{
  assert.ok(ui.includes('setSelectedStart(cell.minutes)'));
  assert.ok(ui.includes('cell.minutes<chosen.startMinutes+120'));
  assert.ok(ui.includes('selected&&styles.start58'));
  assert.ok(ui.includes('inBlock&&styles.inBlock58'));
  assert.ok(ui.includes('Selected · {chosen.timeLabel}'));
  assert.ok(ui.includes('onPress={confirm}'));
  assert.ok(ui.includes('onCreateAt?.(chosen.startMinutes)'));
  assert.ok(ui.includes('accessibilityState={{disabled:!canTap,selected}}'));
});

test('v58 rejects stale selection on confirm, not just in the rendered view',()=>{
  assert.ok(ui.includes('buildCalendarHourGrid58(entries,dayKey,Date.now())'));
  assert.ok(ui.includes('setSelectedStart(null)'));
  assert.ok(ui.includes('setExpired(true)'));
  assert.ok(ui.includes('const interactive=schedulesReady&&!!onCreateAt'));
  assert.ok(ui.includes('const model=schedulesReady?'));
  assert.ok(ui.includes('Loading your organized events before offering time slots'));
});

test('v58 reselects cleanly when the date changes and preserves protected organizer',()=>{
  assert.ok(dayPanel.includes('key={dayKey}'));
  assert.ok(calendar.includes('onCreateOnDay?:(dayKey:string,startMinutes?:number)=>void'));
  assert.ok(app.includes('calendarSchedulesReady={calendarOrganizedFor===userId}'));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
});

test('v58 uses no extra network calls, sensor permissions, timers or third-party calendars',()=>{
  for(const source of [helper,ui]){
    for(const forbidden of ['fetch(', 'SecureStore','setItemAsync',
      'expo-calendar','expo-location','expo-notifications','setInterval(',
      'setTimeout(','Linking']){
      assert.equal(source.includes(forbidden),false,forbidden);
    }
  }
});
