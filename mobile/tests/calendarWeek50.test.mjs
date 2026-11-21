import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries} from '../activityMapCalendar46.ts';
import {calendarDayAgenda48} from '../calendarAgenda48.ts';
import {calendarWeekDays50, shiftCalendarWeek50, calendarWeekLabel50} from '../calendarWeek50.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../MyCalendarPanel46.tsx');
const helper=read('../calendarWeek50.ts');
const event=(id,start,end)=>({
  id,title:id,start_at:new Date(start).toISOString(),end_at:new Date(end).toISOString(),
  status:'ACTIVE',location_name:'Campus',
});
const at=(y,m,d,h)=>new Date(y,m-1,d,h).getTime();

test('Week v50.0 starts on Monday, including a Sunday spanning two months',()=>{
  const days=calendarWeekDays50('2026-11-01');
  assert.deepEqual(days.map(x=>x.key),[
    '2026-10-26','2026-10-27','2026-10-28','2026-10-29',
    '2026-10-30','2026-10-31','2026-11-01'
  ]);
  assert.deepEqual(days.map(x=>x.weekday),['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  assert.equal(calendarWeekLabel50('2026-11-01'),'Oct 26 – Nov 1, 2026');
});

test('Week navigation preserves selected weekday across month and year boundaries',()=>{
  assert.equal(shiftCalendarWeek50('2026-12-31',1),'2027-01-07');
  assert.equal(shiftCalendarWeek50('2027-01-07',-1),'2026-12-31');
  assert.equal(calendarWeekDays50('2027-01-01')[0].key,'2026-12-28');
  assert.equal(calendarWeekDays50('2027-01-01')[6].key,'2027-01-03');
});

test('Week movement is by local dates, not fixed 168-hour UTC offsets',()=>{
  assert.equal(shiftCalendarWeek50('2026-03-07',1),'2026-03-14');
  assert.equal(shiftCalendarWeek50('2026-11-01',-1),'2026-10-25');
  assert.equal(calendarWeekDays50('2026-03-08').length,7);
});

test('Invalid days, reversed and impractical moves fail safely',()=>{
  assert.deepEqual(calendarWeekDays50('2026-02-30'),[]);
  assert.equal(calendarWeekLabel50('bad'),'');
  assert.equal(shiftCalendarWeek50('2026-02-30',1),null);
  assert.equal(shiftCalendarWeek50('2026-11-18',0.5),null);
  assert.equal(shiftCalendarWeek50('2026-11-18',Infinity),null);
  assert.equal(shiftCalendarWeek50('2026-11-18',521),null);
});

test('Week day counts distinguish bookings from saved plans, including overnight',()=>{
  const rows=calendarEntries(
    [event('joined',at(2026,11,18,23),at(2026,11,19,2))],
    [event('organized',at(2026,11,18,23),at(2026,11,19,1))],
    [event('saved',at(2026,11,20,10),at(2026,11,20,11))]
  );
  const days=calendarWeekDays50('2026-11-18');
  const agenda=days.map(day=>calendarDayAgenda48(rows,day.key));
  assert.equal(agenda[2].total,2);
  assert.equal(agenda[2].overlapPairs,1);
  assert.equal(agenda[3].total,2);
  assert.equal(agenda[3].overlapPairs,1);
  assert.equal(agenda[4].saved,1);
  assert.equal(agenda[4].overlapPairs,0);
  assert.equal(agenda[0].total,0);
});

test('Mobile week switch retains day agenda, month grid, Next Up and on-tap details',()=>{
  assert.ok(panel.includes("useState<'month'|'week'>('month')"));
  assert.ok(panel.includes('accessibilityLabel="Month calendar view"'));
  assert.ok(panel.includes('accessibilityLabel="Week calendar view"'));
  assert.ok(panel.includes('accessibilityLabel="Previous week"'));
  assert.ok(panel.includes('accessibilityLabel="Next week"'));
  assert.ok(panel.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(panel.includes('calendarDayAgenda48(entries,day.key)'));
  assert.ok(panel.includes('jumpToDate(next)'));
  assert.ok(panel.includes('key={monthKey} selectedKey={selectedKey}'));
  assert.ok(panel.includes('nextConfirmedEvent49(entries,now)'));
  assert.ok(panel.includes('selectedEntries.map('));
  assert.ok(panel.includes('onPress={()=>onOpen(activity.id)}'));
});

test('Week is local-only, without calendar permissions, push, new API or timers',()=>{
  for(const source of [helper,panel]){
    for(const forbidden of ['fetch(', 'expo-calendar', 'expo-notifications',
      'expo-location', 'SecureStore', 'setInterval(', 'setTimeout(']){
      assert.ok(!source.includes(forbidden),forbidden);
    }
  }
});
