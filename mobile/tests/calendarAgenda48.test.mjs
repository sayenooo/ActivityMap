import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendarEntries, localDayKey, monthCalendarDays } from '../activityMapCalendar46.ts';
import { calendarDayAgenda48, nextCalendarAgendaDay48 } from '../calendarAgenda48.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const grid=read('../MonthCalendarGrid46.tsx');
const panel=read('../MyCalendarPanel46.tsx');
const helper=read('../calendarAgenda48.ts');
const main=read('../MyEventsPanel.tsx');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const app=read('../App.tsx');
const d=(day,hour,minute=0)=>new Date(2026,10,day,hour,minute).toISOString();
const event=(id,from,to,changes={})=>({
  id,title:'Event '+id,location_name:'Campus',
  start_at:from,end_at:to,status:'ACTIVE',...changes
});
const scheduled=()=>calendarEntries(
  [event('joined',d(18,10),d(18,12))],
  [event('owned',d(18,11),d(18,13))],
  [event('saved',d(18,10),d(18,13))]
);

test('Smart Calendar v48.0 counts all three account-verified types without treating saved as bookings',()=>{
  const summary=calendarDayAgenda48(scheduled(),'2026-11-18');
  assert.deepEqual(summary,{
    total:3,joined:1,organized:1,saved:1,overlapIds:['joined','owned'],overlapPairs:1
  });
});

test('Back-to-back activities and unrelated days are conflict-free',()=>{
  const rows=calendarEntries([
    event('a',d(18,8),d(18,9)),
    event('b',d(18,9),d(18,10)),
  ],[],[]);
  assert.equal(calendarDayAgenda48(rows,'2026-11-18').overlapPairs,0);
  assert.deepEqual(calendarDayAgenda48(rows,'2026-11-19').overlapIds,[]);
  assert.equal(calendarDayAgenda48(rows,'2026-11-19').total,0);
});

test('Only saved plans cannot cause a confirmed overlap warning',()=>{
  const rows=calendarEntries([],
    [event('organized',d(18,9),d(18,12))],
    [event('saved',d(18,9),d(18,12)),
      event('saved2',d(18,10),d(18,11))]);
  const summary=calendarDayAgenda48(rows,'2026-11-18');
  assert.equal(summary.total,3);
  assert.equal(summary.saved,2);
  assert.equal(summary.overlapPairs,0);
  assert.deepEqual(summary.overlapIds,[]);
});

test('Three confirmed overlapping events count three pairs, each ID once',()=>{
  const rows=calendarEntries([event('a',d(18,9),d(18,13))],
    [event('b',d(18,10),d(18,12)),event('c',d(18,11),d(18,14))],[]);
  const x=calendarDayAgenda48(rows,'2026-11-18');
  assert.equal(x.overlapPairs,3);
  assert.deepEqual(x.overlapIds,['a','b','c']);
});

test('Overnight event is counted on each local calendar day where it occurs',()=>{
  const rows=calendarEntries([event('a',d(18,23),d(19,1))],[],[]);
  assert.equal(calendarDayAgenda48(rows,'2026-11-18').total,1);
  assert.equal(calendarDayAgenda48(rows,'2026-11-19').total,1);
  assert.equal(calendarDayAgenda48(rows,'2026-11-20').total,0);
});

test('Bad day keys return a zero-safe agenda instead of a fake date',()=>{
  const invalid=calendarDayAgenda48(scheduled(),'2026-02-30');
  assert.deepEqual(invalid,{
    total:0,joined:0,organized:0,saved:0,overlapIds:[],overlapPairs:0
  });
  assert.equal(calendarDayAgenda48([], 'bad-date').total,0);
});

test('Next event favors an ongoing item over a later start and returns current local day',()=>{
  const clock=new Date(2026,10,18,11,30).getTime();
  const rows=calendarEntries([event('ongoing',d(18,10),d(18,13))],
    [event('tomorrow',d(19,9),d(19,12))],[]);
  assert.equal(nextCalendarAgendaDay48(rows,clock),'2026-11-18');
  assert.equal(nextCalendarAgendaDay48(rows,new Date(2026,10,18,14).getTime()),
    '2026-11-19');
});

test('Next event does not pick expired, cancelled, completed or invalid rows',()=>{
  const clock=new Date(2026,10,18,14).getTime();
  const rows=calendarEntries([
    event('ended',d(18,10),d(18,12)),
    event('completed',d(19,10),d(19,12),{status:'COMPLETED'}),
  ],[],[
    event('saved',d(20,10),d(20,11)),
  ]);
  assert.equal(nextCalendarAgendaDay48(rows,clock),'2026-11-20');
  assert.equal(nextCalendarAgendaDay48(rows,new Date(2026,10,21).getTime()),null);
  assert.equal(nextCalendarAgendaDay48(rows,NaN),null);
  assert.equal(nextCalendarAgendaDay48([],clock),null);
});

test('Day summaries do not mutate input entries or overwrite data for other accounts',()=>{
  const rows=scheduled(), copy=rows.slice();
  const values=rows.map(x=>x.activity.id);
  calendarDayAgenda48(rows,'2026-11-18');
  nextCalendarAgendaDay48(rows,new Date(2026,10,18,1).getTime());
  assert.deepEqual(rows,copy);
  assert.deepEqual(rows.map(x=>x.activity.id),values);
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes('calendarOrganized={calendarOrganizedFor === userId ? organizedChats : []}'));
  assert.ok(app.includes('calendarSaved={favoriteReady ? items.filter(a => favoriteIds.includes(a.id)) : []}'));
});

test('Grid shows accurate local-day count and an overlap marker without changing picker use',()=>{
  assert.ok(grid.includes('dayCounts?: Readonly<Record<string, number>>'));
  assert.ok(grid.includes('conflictKeys?: readonly string[]'));
  assert.ok(grid.includes('const hasConflict=conflicts.has(day.key)'));
  assert.ok(grid.includes("hasConflict ? '!' : count > 9 ? '9+' : String(count)"));
  assert.ok(grid.includes('isMarked && <View'));
  assert.ok(grid.includes('onMonthChange?.(localDayKey(nextMonth).slice(0,7))'));
  assert.equal(monthCalendarDays(new Date(2026,10,1)).filter(d=>d.inMonth).length,30);
});

test('Today and Next event buttons sync selected day and remount month on navigation',()=>{
  assert.ok(panel.includes('Smart Calendar v48.0'));
  assert.ok(panel.includes('accessibilityLabel="Jump to today"'));
  assert.ok(panel.includes('accessibilityLabel="Jump to next planned event"'));
  assert.ok(panel.includes('disabled={nextEventKey===null}'));
  assert.ok(panel.includes('key={monthKey} selectedKey={selectedKey}'));
  assert.ok(panel.includes('onPress={()=>jumpToDate(localDayKey(Date.now()))}'));
  assert.ok(panel.includes('onPress={()=>{if(nextEventKey)jumpToDate(nextEventKey);}}'));
  assert.ok(panel.includes('onSelect={day=>jumpToDate(day)}'));
  // v63: month navigation also preserves the selected date when returning from details.
  assert.ok(panel.includes("onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'-01');"));
  assert.ok(panel.includes("onSelectedDayChange63?.(month+'-01');"));
});

test('Day summary and per-card warning are truthful and do not mark Saved plans',()=>{
  assert.ok(panel.includes('calendarDayAgenda48(entries,selectedKey)'));
  assert.ok(panel.includes('dayCounts[day.key]=summary.total'));
  assert.ok(panel.includes('if(summary.overlapPairs>0)conflictKeys.push(day.key)'));
  assert.ok(panel.includes('dayCounts={dayCounts} conflictKeys={conflictKeys}'));
  assert.ok(panel.includes('selectedAgenda.overlapIds.length'));
  assert.ok(panel.includes("Saved plans aren't bookings"));
  assert.ok(panel.includes("kind!=='saved' && selectedAgenda.overlapIds.includes(activity.id)"));
  assert.ok(panel.includes('Not registered · Open details to join'));
});

test('Keeps existing calendar controls, account protection and chat navigation unchanged',()=>{
  assert.ok(main.includes('calendarMode && <MyCalendarPanel46'));
  assert.ok(main.includes('onOpenCalendarEvent?.(activityId)'));
  assert.ok(main.includes("const canChat = chatEnabled && canOpenMyEventChat(p, now)"));
  assert.ok(main.includes('onPress={() => onOpenChat(p)}'));
  assert.ok(main.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(panel.includes('onPress={()=>onOpen(activity.id)}'));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-calendar'));
  assert.ok(!helper.includes('expo-location'));
});

test('Launcher identifies Smart Calendar v48.0 and rejects stale copies',()=>{
  assert.ok(helper.includes('Smart Calendar v48.0'));
  assert.ok(launcher.includes("$expectedSmartCalendarMarker = 'Smart Calendar v48.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP SMART CALENDAR'));
});
