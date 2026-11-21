import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries} from '../activityMapCalendar46.ts';
import {buildDayTimeline51,timelineDuration51} from '../calendarDayTimeline51.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../calendarDayTimeline51.ts');
const panel=read('../DayTimelinePanel51.tsx');
const parent=read('../MyCalendarPanel46.tsx');
const app=read('../App.tsx');
const at=(day,hour,minute=0)=>new Date(2026,10,day,hour,minute).toISOString();
const activity=(id,day,start,end,overrides={})=>({
  id,title:'Activity '+id,location_name:'Campus',status:'ACTIVE',
  start_at:at(day,start),end_at:at(day,end),...overrides,
});
const make=(joined=[],organized=[],saved=[])=>
  calendarEntries(joined,organized,saved);
const gaps=timeline=>timeline.rows.filter(row=>row.type==='gap');
const events=timeline=>timeline.rows.filter(row=>row.type==='event');

test('v51 creates exact free gaps around confirmed bookings in the 08–22 window',()=>{
  const entries=make([
    activity('morning',18,9,10),
    activity('lunch',18,12,13),
  ]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),[
    '08:00–09:00','10:00–12:00','13:00–22:00',
  ]);
  assert.deepEqual(events(timeline).map(row=>row.timeLabel),[
    '09:00–10:00','12:00–13:00',
  ]);
  assert.equal(timeline.unbookedMinutes,12*60);
  assert.equal(timeline.bookedCount,2);
  assert.equal(timeline.savedCount,0);
  assert.equal(timeline.planningWindowLabel,'08:00–22:00');
});

test('Overlapping booked events merge for gap calculation but each event stays clickable',()=>{
  const entries=make([activity('a',18,9,11)],
    [activity('b',18,10,12)],[]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.equal(timeline.bookedCount,2);
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),[
    '08:00–09:00','12:00–22:00'
  ]);
  assert.equal(timeline.unbookedMinutes,11*60);
  assert.deepEqual(events(timeline).map(row=>row.entry.activity.id),['a','b']);
});

test('Back-to-back events create no phantom free slot',()=>{
  const entries=make([activity('first',18,8,10),activity('second',18,10,12)]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),['12:00–22:00']);
  assert.equal(timeline.unbookedMinutes,10*60);
});

test('Saved plans appear as tentative timeline entries but never block free slots',()=>{
  const entries=make([], [activity('confirmed',18,11,12)],
    [activity('saved',18,9,13),activity('saved2',18,17,18)]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),[
    '08:00–11:00','12:00–22:00'
  ]);
  assert.equal(timeline.unbookedMinutes,13*60);
  assert.equal(timeline.bookedCount,1);
  assert.equal(timeline.savedCount,2);
  assert.equal(events(timeline).find(row=>row.entry.activity.id==='saved').entry.kind,'saved');
});

test('Day without confirmed ActivityMap events stays explicitly unbooked even if plans exist',()=>{
  const entries=make([],[],[activity('tentative',18,10,11)]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.equal(timeline.unbookedMinutes,14*60);
  assert.equal(timeline.bookedCount,0);
  assert.equal(timeline.savedCount,1);
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),['08:00–22:00']);
});

test('Overnight event is clipped to each local day and never silently disappears',()=>{
  const overnight=activity('overnight',18,23,23,{
    end_at:at(19,2),
  });
  const entries=make([overnight]);
  const first=events(buildDayTimeline51(entries,'2026-11-18'))[0];
  const second=events(buildDayTimeline51(entries,'2026-11-19'))[0];
  assert.equal(first.timeLabel,'23:00–24:00');
  assert.equal(first.continuesIntoNext,true);
  assert.equal(first.continuesFromPrevious,false);
  assert.equal(second.timeLabel,'00:00–02:00');
  assert.equal(second.continuesFromPrevious,true);
  assert.equal(second.continuesIntoNext,false);
  assert.equal(buildDayTimeline51(entries,'2026-11-20').bookedCount,0);
});

test('Activity crossing the planning-window boundaries is displayed completely',()=>{
  const entries=make([activity('early',18,6,9),activity('late',18,21,23)]);
  const timeline=buildDayTimeline51(entries,'2026-11-18');
  assert.deepEqual(events(timeline).map(row=>row.timeLabel),
    ['06:00–09:00','21:00–23:00']);
  assert.deepEqual(gaps(timeline).map(row=>row.timeLabel),['09:00–21:00']);
  assert.equal(timeline.unbookedMinutes,12*60);
});

test('Invalid date, reversed schedule and cancelled activity cannot create fake bookings',()=>{
  assert.deepEqual(buildDayTimeline51([],'2026-02-30').rows,[]);
  assert.equal(buildDayTimeline51([],'not-a-day').unbookedMinutes,0);
  const invalid={
    ...activity('bad',18,12,11),
    start_at:at(18,12),
  };
  const entries=make([invalid,activity('canceled',18,9,10,{status:'CANCELLED'})]);
  assert.equal(buildDayTimeline51(entries,'2026-11-18').bookedCount,0);
  assert.deepEqual(gaps(buildDayTimeline51(entries,'2026-11-18')).map(r=>r.timeLabel),
    ['08:00–22:00']);
});

test('Does not mutate authenticated calendar input and durations format correctly',()=>{
  const source=make([activity('confirmed',18,9,10)],[],
    [activity('tentative',18,9,10)]);
  const original=source.map(row=>({kind:row.kind,id:row.activity.id}));
  buildDayTimeline51(source,'2026-11-18');
  assert.deepEqual(source.map(row=>({kind:row.kind,id:row.activity.id})),original);
  assert.equal(timelineDuration51(0),'0 min');
  assert.equal(timelineDuration51(45),'45 min');
  assert.equal(timelineDuration51(60),'1h');
  assert.equal(timelineDuration51(145),'2h 25m');
});

test('UI preserves month, week, existing cards, on-tap details and conflict warnings',()=>{
  assert.ok(parent.includes("useState<'timeline'|'cards'>('timeline')"));
  assert.ok(parent.includes('accessibilityLabel="Day timeline view"'));
  assert.ok(parent.includes('accessibilityLabel="Day cards view"'));
  assert.ok(parent.includes('dayMode===\'timeline\' ? <DayTimelinePanel51'));
  assert.ok(parent.includes('entries={entries} dayKey={selectedKey}'));
  assert.ok(parent.includes('overlapIds={selectedAgenda.overlapIds} onOpen={onOpen}'));
  assert.ok(parent.includes('selectedEntries.map('));
  assert.ok(parent.includes('key={monthKey} selectedKey={selectedKey}'));
  assert.ok(parent.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(panel.includes('onPress={()=>onOpen(row.entry.activity.id)}'));
  assert.ok(panel.includes('overlapIds.includes(row.entry.activity.id)'));
  assert.ok(panel.includes("row.entry.kind==='saved'"));
  assert.ok(panel.includes('Your other calendars and commitments'));
});

test('No new network endpoints, device permissions, storage or background jobs',()=>{
  for(const source of [helper,panel]){
    for(const forbidden of ['fetch(', 'expo-calendar', 'expo-location',
      'expo-notifications', 'SecureStore', 'setInterval(', 'setTimeout('])
      assert.ok(!source.includes(forbidden),forbidden);
  }
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
});
