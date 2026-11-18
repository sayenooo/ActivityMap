import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries,localDayKey} from '../activityMapCalendar46.ts';
import {calendarWeekDays50} from '../calendarWeek50.ts';
import {calendarWeekAvailability60} from '../weekAvailability60.ts';
import {calendarDurationChoices59} from '../calendarDuration59.ts';
import {calendarCreateDraft55} from '../calendarCreate55.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const modelSource=read('../weekAvailability60.ts');
const panel=read('../WeekPlannerPanel60.tsx');
const calendar=read('../MyCalendarPanel46.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');
const key=(day)=>localDayKey(new Date(2026,10,day,12));
const now=(day,hour=12,minute=0)=>new Date(2026,10,day,hour,minute).getTime();
const event=(id,day,start,end,status='ACTIVE')=>({
  id,title:'Activity '+id,status,
  start_at:new Date(2026,10,day,Math.floor(start),Math.round((start%1)*60)).toISOString(),
  end_at:new Date(2026,10,day,Math.floor(end),Math.round((end%1)*60)).toISOString(),
  location_name:'Sejong',
});
const merge=(joined=[],organized=[],saved=[])=>
  calendarEntries(joined,organized,saved);
const week=(entries=[],day=18,clock=now(16,6),duration=120)=>
  calendarWeekAvailability60(entries,key(day),clock,duration);
const period=(day,type)=>day.periods.find(p=>p.key===type);

test('v60 Monday-to-Sunday is correct including weekday names and full week',()=>{
  const model=week();
  assert.deepEqual(model.days.map(d=>d.dayKey),
    ['2026-11-16','2026-11-17','2026-11-18','2026-11-19',
     '2026-11-20','2026-11-21','2026-11-22']);
  assert.deepEqual(model.days.map(d=>d.weekday),
    ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  assert.equal(model.daysWithStarts,7);
});

test('v60 counts true eligible start times rather than blocks or hours',()=>{
  const model=week();
  assert.equal(model.totalStarts,175);
  assert.ok(model.days.every(d=>d.total===25));
  assert.ok(model.days.every(d=>d.bookedCount===0));
  assert.ok(model.days.every(d=>d.savedCount===0));
  assert.equal(model.days[0].periods.reduce((sum,p)=>sum+p.count,0),25);
});

test('v60 three visible bands cover all morning afternoon evening starts exactly',()=>{
  const monday=week().days[0];
  assert.deepEqual(monday.periods.map(p=>p.label),
    ['Morning','Afternoon','Evening']);
  assert.deepEqual(monday.periods.map(p=>p.count),[8,10,7]);
  assert.deepEqual(monday.periods.map(p=>p.first.timeLabel),
    ['08:00–10:00','12:00–14:00','17:00–19:00']);
});

test('v60 duration changes the entire week to 30-minute and 4-hour starts',()=>{
  const short=week([],18,now(16,6),30);
  const long=week([],18,now(16,6),240);
  assert.equal(short.totalStarts,7*28);
  assert.equal(long.totalStarts,7*21);
  assert.equal(short.days[0].periods[2].count,10);
  assert.equal(long.days[0].periods[2].count,3);
  assert.equal(long.days[0].periods[2].first.timeLabel,'17:00–21:00');
});

test('v60 older days remain listed but no invalid starts are exposed',()=>{
  const model=week([],18,now(18,12),60);
  assert.equal(model.days[0].past,true);
  assert.equal(model.days[1].past,true);
  assert.equal(model.days[0].total,0);
  assert.equal(model.days[1].total,0);
  assert.equal(model.days[2].past,false);
  assert.ok(model.days[2].total>0);
  assert.ok(model.days[6].total>0);
});

test('v60 today respects 10-minute buffer separately from tomorrow',()=>{
  const model=week([],18,now(18,16,56),60);
  const today=model.days[2];
  assert.equal(period(today,'morning').count,0);
  assert.equal(period(today,'afternoon').count,0);
  assert.equal(period(today,'evening').first.startMinutes,1050);
  assert.ok(model.days[3].total>today.total);
});

test('v60 joined booking removes starts only on its actual calendar day',()=>{
  const booked=merge([event('gym',18,12,14)]);
  const model=week(booked);
  assert.equal(model.days[2].bookedCount,1);
  assert.ok(model.days[2].total<25);
  assert.equal(model.days[1].total,25);
  assert.equal(model.days[3].total,25);
  assert.equal(period(model.days[2],'afternoon').first.startMinutes,840);
});

test('v60 organizer and joined overlap remain distinct booked events',()=>{
  const items=merge([event('joined',19,10,12)],
    [event('organized',19,11,13)]);
  const model=week(items);
  assert.equal(model.days[3].bookedCount,2);
  assert.ok(!model.days[3].periods.some(p=>p.first?.startMinutes===600));
  assert.equal(model.days[4].bookedCount,0);
});

test('v60 tentative saved plan appears in count but never reserves a start',()=>{
  const withSaved=merge([],[],[event('star',20,8,22)]);
  const model=week(withSaved);
  assert.equal(model.days[4].savedCount,1);
  assert.equal(model.days[4].bookedCount,0);
  assert.equal(model.days[4].total,25);
  assert.equal(model.days[4].periods[0].first.timeLabel,'08:00–10:00');
});

test('v60 completed and canceled bookings cannot claim the week is occupied',()=>{
  const items=merge([event('old',18,8,22,'COMPLETED')],
    [event('cancel',19,8,22,'CANCELLED')]);
  const model=week(items);
  assert.equal(model.days[2].total,25);
  assert.equal(model.days[3].total,25);
  assert.equal(model.days[2].bookedCount,0);
  assert.equal(model.days[3].bookedCount,0);
});

test('v60 overnight event occupies next morning without fake free starts',()=>{
  const overnight={id:'overnight',status:'ACTIVE',
    start_at:new Date(2026,10,18,23).toISOString(),
    end_at:new Date(2026,10,19,10,15).toISOString()};
  const model=week(merge([overnight]),18,now(16,6),30);
  const thursday=model.days[3];
  assert.equal(thursday.bookedCount,1);
  assert.equal(period(thursday,'morning').first.startMinutes,630);
  assert.equal(period(thursday,'morning').first.timeLabel,'10:30–11:00');
});

test('v60 minute-level partial bookings prevent crossing their actual start',()=>{
  const items=merge([event('partial',18,10.25,10.75)]);
  const model=week(items,18,now(16,6),30);
  const wednesday=model.days[2];
  const all=calendarDurationChoices59(items,key(18),now(16,6),30);
  assert.ok(!all.some(x=>x.startMinutes===600));
  assert.ok(!all.some(x=>x.startMinutes===630));
  assert.equal(wednesday.bookedCount,1);
  assert.equal(period(wednesday,'morning').first.startMinutes,480);
});

test('v60 shortened slots work inside a gap too short for two hours',()=>{
  const events=merge([event('a',18,9,11),event('b',18,12,22)]);
  const short=week(events,18,now(16,6),60);
  const long=week(events,18,now(16,6),120);
  assert.ok(short.days[2].total>0);
  assert.equal(long.days[2].total,0);
  assert.equal(period(short.days[2],'morning').first.startMinutes,480);
  assert.ok(calendarDurationChoices59(events,key(18),now(16,6),60)
    .some(slot=>slot.startMinutes===660));
});

test('v60 week near the strict 14-day horizon disables far-out days',()=>{
  const model=week([],30,now(18,12),120);
  assert.equal(model.days[0].dayKey,'2026-11-30');
  assert.equal(model.days[1].dayKey,'2026-12-01');
  assert.equal(model.days[2].dayKey,'2026-12-02');
  assert.ok(model.days[0].total>0);
  assert.ok(model.days[1].total>0);
  assert.ok(model.days[2].total>0);
  assert.ok(model.days.slice(3).every(d=>d.total===0));
});

test('v60 past and far-future weeks stay navigable but never claim availability',()=>{
  const old=calendarWeekAvailability60([], '2026-11-01',now(18),120);
  assert.equal(old.days.length,7);
  assert.equal(old.totalStarts,0);
  assert.equal(old.daysWithStarts,0);
  const future=calendarWeekAvailability60([], '2026-12-20',now(18),60);
  assert.equal(future.days.length,7);
  assert.equal(future.totalStarts,0);
  assert.equal(future.daysWithStarts,0);
});

test('v60 week navigation remains local and Monday-first across year boundary',()=>{
  const days=calendarWeekDays50('2027-01-01');
  const model=calendarWeekAvailability60([], '2027-01-01',now(18),30);
  assert.deepEqual(model.days.map(d=>d.dayKey),days.map(d=>d.key));
  assert.equal(model.days[0].dayKey,'2026-12-28');
  assert.equal(model.days[6].dayKey,'2027-01-03');
  assert.equal(model.totalStarts,0);
});

test('v60 invalid date, clock and duration fail closed without fake days',()=>{
  for(const date of ['bad','2026-02-30','2026-13-15']){
    const model=calendarWeekAvailability60([],date,now(18),60);
    assert.deepEqual(model.days,[]);
    assert.equal(model.totalStarts,0);
  }
  for(const bad of [0,15,45,NaN,Infinity,-30]){
    assert.deepEqual(calendarWeekAvailability60([],key(18),now(18),bad).days,[]);
  }
  assert.deepEqual(calendarWeekAvailability60([],key(18),NaN,30).days,[]);
});

test('v60 every period first selection is in the v59 validated start list',()=>{
  const entries=merge([event('busy',18,12,15)]);
  const model=week(entries,18,now(16,6),90);
  for(const day of model.days){
    const valid=calendarDurationChoices59(entries,day.dayKey,now(16,6),90);
    for(const period of day.periods){
      if(!period.first){
        assert.equal(period.count,0);
        continue;
      }
      assert.ok(valid.some(x=>x.startMinutes===period.first.startMinutes));
      const draft=calendarCreateDraft55(day.dayKey,now(16,6),
        period.first.startMinutes,90);
      assert.ok(draft);
      assert.equal(draft.endAt,period.first.endAt);
    }
  }
});

test('v60 new Week panel leaves existing month and day controls intact',()=>{
  assert.ok(calendar.includes("useState<'month'|'week'>('month')"));
  assert.ok(calendar.includes("viewMode==='week'&&"));
  assert.ok(calendar.includes('WeekPlannerPanel60 entries={entries}'));
  assert.ok(calendar.includes('onSelectDay={jumpToDate}'));
  assert.ok(calendar.includes('onCreateTwoHours={onCreateOnDay?'));
  assert.ok(calendar.includes('onCreateWithDuration59(day,startMinutes,durationMinutes)'));
  assert.ok(calendar.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(calendar.includes("dayMode==='timeline' ? <DayTimelinePanel51"));
  assert.ok(calendar.includes("dayMode==='cards'"));
});

test('v60 UI displays all seven weekdays with time-of-day counts and navigation',()=>{
  assert.ok(panel.includes('model.days.map(day=>'));
  assert.ok(panel.includes('day.periods.map(period=>'));
  assert.ok(panel.includes('period.count'));
  assert.ok(panel.includes('period.first?.timeLabel'));
  assert.ok(panel.includes('onSelectDay(day.dayKey)'));
  assert.ok(panel.includes('Week duration ${option.label}'));
  assert.ok(panel.includes('CALENDAR_DURATIONS59.map(option=>'));
  assert.ok(panel.includes('duration===option.minutes'));
  assert.ok(panel.includes("setPending(null)"));
});

test('v60 UI confirms a preview and revalidates with fresh clock before creating',()=>{
  assert.ok(panel.includes('setPending({dayKey:day.dayKey,'));
  assert.ok(panel.includes('calendarWeekAvailability60('));
  assert.ok(panel.includes('entries,selectedDayKey,Date.now(),duration'));
  assert.ok(panel.includes('if(!stillValid)'));
  assert.ok(panel.includes('setExpired(true)'));
  assert.ok(panel.includes('onPress={confirm}'));
  assert.ok(panel.includes('if(duration===120)onCreateTwoHours?.(pending.dayKey,pending.startMinutes)'));
  assert.ok(panel.includes('else onCreateDuration?.(pending.dayKey,pending.startMinutes,duration)'));
});

test('v60 prevents false availability before organizer schedule is loaded',()=>{
  assert.ok(panel.includes('const model=schedulesReady?'));
  assert.ok(panel.includes('if(!schedulesReady||!canCreate||!pending||!chosen)return'));
  assert.ok(panel.includes('Checking your organized events before showing free starts'));
  assert.ok(calendar.includes('schedulesReady={schedulesReady}'));
  assert.ok(app.includes('calendarSchedulesReady={calendarOrganizedFor===userId}'));
});

test('v60 uses account-protected creation and preserves v54 draft confirmation',()=>{
  assert.ok(app.includes('accountId:userId,dayKey,requestId:++calendarCreateSequence55.current'));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('calendarCreateDraft55(selectedDay,Date.now(),chosenStart,chosenDuration)'));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
});

test('v60 availability code adds no network, geolocation, device calendar or storage',()=>{
  for(const src of [modelSource,panel]){
    for(const forbidden of ['fetch(', 'SecureStore','setItemAsync','setInterval(',
      'setTimeout(', 'expo-location','expo-calendar','expo-notifications',
      'Linking','/me/activities','/me/organized']){
      assert.equal(src.includes(forbidden),false,forbidden);
    }
  }
});
