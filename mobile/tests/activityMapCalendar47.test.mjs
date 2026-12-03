import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { localDayKey,dayKeyFromParts,localDayFromKey,dateInputFromKey,
  shiftCalendarMonth,monthCalendarDays,calendarEntries,eventsOnCalendarDay } from '../activityMapCalendar46.ts';
import {formatBookingTime,bookingTimeParts,BOOKING_HOURS,BOOKING_MINUTES} from '../organizerBookingPicker47.ts';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const grid=read('../MonthCalendarGrid46.tsx'),cal=read('../MyCalendarPanel46.tsx');
const picker=read('../OrganizerDateTimePicker47.tsx'),form=read('../OrganizerPanel.tsx');
const mine=read('../MyEventsPanel.tsx'),details=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx'),launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const activity=(id,start,end,extra={})=>({id,title:id,category:'Sports',
  location_name:'Campus',start_at:start,end_at:end,status:'ACTIVE',...extra});

test('Calendar v46 Monday-first leap year and year boundary',()=>{
  const feb=monthCalendarDays(new Date(2028,1,1));
  assert.equal(feb[0].key,'');
  assert.equal(feb[1].key,'2028-02-01');
  assert.equal(feb.filter(d=>d.inMonth).length,29);
  assert.ok(feb.some(d=>d.key==='2028-02-29'));
  assert.equal(feb.length%7,0);
  const jan=shiftCalendarMonth(new Date(2026,11,1),1);
  assert.equal(jan.getMonth(),0);
  assert.equal(jan.getFullYear(),2027);
});

test('Calendar validates local dates, never rolls impossible dates',()=>{
  assert.equal(dayKeyFromParts('29.02.2028'),'2028-02-29');
  assert.equal(dayKeyFromParts('29.02.2027'),null);
  assert.equal(dayKeyFromParts('31.04.2027'),null);
  assert.equal(dayKeyFromParts('invalid'),null);
  assert.equal(dateInputFromKey('2027-01-06'),'06.01.2027');
  assert.equal(dateInputFromKey('2027-02-30'),null);
  assert.equal(localDayFromKey('2026-02-30'),null);
  assert.equal(localDayKey(new Date(2026,10,18)),'2026-11-18');
});

test('Merged calendar prioritizes joined then organized then saved, without duplicates',()=>{
  const start='2026-11-18T10:00:00Z',end='2026-11-18T12:00:00Z';
  const rows=calendarEntries([activity('a',start,end)],
    [activity('b',start,end),activity('a',start,end)],
    [activity('c',start,end),activity('b',start,end)]);
  assert.deepEqual(rows.map(r=>[r.activity.id,r.kind]),
    [['a','joined'],['b','organized'],['c','saved']]);
});

test('Cancelled, invalid, and reversed events are absent',()=>{
  const s='2026-11-18T10:00:00Z',e='2026-11-18T11:00:00Z';
  const rows=calendarEntries([activity('bad',s,e,{status:'CANCELLED'})],
    [activity('reverse',e,s)],[activity('invalid','bad',e),activity('ok',s,e)]);
  assert.deepEqual(rows.map(r=>r.activity.id),['ok']);
});

test('Overnight events display on both local days and back-to-back ends cleanly',()=>{
  const from=new Date(2026,10,18,23,0).toISOString();
  const until=new Date(2026,10,19,1,0).toISOString();
  const later=new Date(2026,10,19,2,0).toISOString();
  const rows=calendarEntries([activity('overnight',from,until),
    activity('later',until,later)],[],[]);
  assert.deepEqual(eventsOnCalendarDay(rows,'2026-11-18').map(r=>r.activity.id),['overnight']);
  assert.deepEqual(eventsOnCalendarDay(rows,'2026-11-19').map(r=>r.activity.id),['overnight','later']);
  assert.deepEqual(eventsOnCalendarDay(rows,'2026-02-30'),[]);
});

test('Booking Picker v47 has all hours and every minute',()=>{
  assert.equal(BOOKING_HOURS.length,24);
  assert.deepEqual([BOOKING_HOURS[0],BOOKING_HOURS.at(-1)],[0,23]);
  assert.equal(BOOKING_MINUTES.length,60);
  assert.deepEqual([BOOKING_MINUTES[0],BOOKING_MINUTES.at(-1)],[0,59]);
  assert.equal(formatBookingTime(7,5),'07:05');
  assert.equal(formatBookingTime(23,55),'23:55');
  assert.equal(formatBookingTime(24,0),null);
  assert.equal(formatBookingTime(10,60),null);
  assert.deepEqual(bookingTimeParts('14:30'),{hour:14,minute:30});
  assert.deepEqual(bookingTimeParts('invalid'),{hour:12,minute:0});
});

test('Reusable calendar grid supports marks, bounds, and month navigation',()=>{
  assert.ok(grid.includes('monthCalendarDays(month)'));
  assert.ok(grid.includes('accessibilityLabel="Previous month"'));
  assert.ok(grid.includes('accessibilityLabel="Next month"'));
  assert.ok(grid.includes('accessibilityState={{selected:isSelected,disabled}}'));
  assert.ok(grid.includes('onPress={()=>onSelect(day.key)}'));
  assert.ok(grid.includes('onMonthChange?.(localDayKey(nextMonth).slice(0,7))'));
  assert.ok(grid.includes('marked.has(day.key)'));
});

test('My Calendar tab displays real joined, created and saved plans distinctly',()=>{
  assert.ok(mine.includes('My Calendar v46.0'));
  assert.ok(mine.includes('accessibilityLabel="My Calendar view"'));
  assert.ok(mine.includes('calendarOrganized'));
  assert.ok(mine.includes('calendarSaved'));
  assert.ok(cal.includes('calendarEntries(joined,organized,saved)'));
  assert.ok(cal.includes('eventsOnCalendarDay(entries,selectedKey)'));
  assert.ok(cal.includes("'Saved plan'"));
  assert.ok(cal.includes('Not registered · Open details to join'));
  // v63: month navigation also preserves the selected date when returning from details.
  assert.ok(cal.includes("onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'-01');"));
  assert.ok(cal.includes("onSelectedDayChange63?.(month+'-01');"));
});

test('Calendar is account-bound and saved activities are server-backed favorites',()=>{
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes('calendarOrganized={calendarOrganizedFor === userId ? organizedChats : []}'));
  assert.ok(app.includes('calendarSaved={favoriteReady ? items.filter(a => favoriteIds.includes(a.id)) : []}'));
  assert.ok(app.includes("api<Activity[]>('/me/organized', token)"));
  assert.ok(app.includes('setCalendarOrganizedFor(null)'));
  assert.ok(!cal.includes('fetch('));
});

test('Details offers an explicit in-app planning action distinct from joining',()=>{
  assert.ok(details.includes('Add activity to My Calendar'));
  assert.ok(details.includes('Saved in My Calendar'));
  assert.ok(details.includes('Saving a plan also adds it to Favorites; joining is a separate action.'));
  assert.ok(details.includes('onPress={onToggleFavorite}'));
  assert.ok(details.includes('Add activity to Google Calendar'));
});

test('Organizer uses new touch controls for all four schedule fields',()=>{
  assert.ok(form.includes('Organizer Booking Picker v47.0'));
  assert.ok(form.includes('const [openSchedulePicker,setOpenSchedulePicker]'));
  assert.ok(form.includes('date from calendar'));
  assert.ok(form.includes('time from slots'));
  assert.ok(form.includes('OrganizerDateTimePicker47'));
  assert.ok(form.includes("isNewStart={!editing && key==='startAt'}"));
  assert.ok(form.includes("onDone={()=>setOpenSchedulePicker(null)}"));
  assert.ok(form.includes('next.checkInOpensAt = dateTimeParts('));
  assert.ok(form.includes('payload = validateActivityDraft(normalized, editing)'));
});

test('Picker restricts new event date but allows manual edit',()=>{
  assert.ok(picker.includes('BOOKING_HOURS.map'));
  assert.ok(picker.includes('BOOKING_MINUTES.map'));
  assert.ok(picker.includes('snapToInterval'));
  assert.ok(picker.includes('maxKey={isNewStart?limitKey:undefined}'));
  assert.ok(picker.includes('minKey={isNewStart?todayKey:undefined}'));
  assert.ok(picker.includes('accessibilityLabel="Done choosing time"'));
  assert.ok(form.includes('Prefer typing? Enter date/time manually'));
  assert.ok(form.includes('manualScheduleEntry && <View'));
  assert.ok(form.includes('resolveLocalTime(timeInputs.startAt'));
});

test('Windows launcher verifies My Calendar and booking picker',()=>{
  assert.ok(launcher.includes("$expectedMyCalendarMarker = 'My Calendar v46.0'"));
  assert.ok(launcher.includes("$expectedBookingPickerMarker = 'Organizer Booking Picker v47.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MY CALENDAR'));
  assert.ok(launcher.includes('STALE ACTIVITYMAP BOOKING PICKER'));
});
