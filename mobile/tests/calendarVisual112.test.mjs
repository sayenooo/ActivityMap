import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {AM108} from '../activityMapTheme108.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../CalendarScreen63.tsx');
const panel=read('../MyCalendarPanel46.tsx');
const month=read('../MonthCalendarGrid46.tsx');

test('v112 Calendar uses original deep-ink ActivityMap identity and not a generic web widget',()=>{
 assert.equal(AM108.ink,'#121A33');
 assert.equal(AM108.primary,'#245BFF');
 assert.equal(AM108.lime,'#D9FF69');
 assert.ok(screen.includes("import {AM108} from './activityMapTheme108'"));
 assert.ok(screen.includes('ACTIVITYMAP  /  YOUR PLANS'));
 assert.ok(screen.includes('headerOrbit112'));
 assert.ok(screen.includes('backgroundColor:AM108.ink'));
});
test('v112 full screen keeps account-scoped real joined, organized and saved sources',()=>{
 for(const term of [
  'groupMyEvents(participations,now)',
  '[...groups.upcoming,...groups.past]',
  'joined={joined} organized={organized} saved={saved}',
  'key={accountId} accountId={accountId}',
  'schedulesReady={schedulesReady}',
 ])assert.ok(screen.includes(term),term);
});
test('v112 screen back, refresh and chats still point to the original callbacks',()=>{
 for(const term of ['onPress={onBack}','onPress={onRefresh}',
  'onPress={onOpenChats64}','accessibilityLabel="Refresh calendar"',
  'accessibilityLabel="Back to My Events"','accessibilityLabel="Open Chats inbox"',
  'disabled={refreshing}']){
  assert.ok(screen.includes(term),term);
 }
});
test('v112 hero supports longer copy, safe decoration and small-screen actions',()=>{
 assert.ok(screen.includes('pointerEvents="none" style={styles.headerOrbit112}'));
 assert.ok(screen.includes('titleGroup63:{flex:1'));
 assert.ok(screen.includes('shortcuts64:{flexDirection:'));
 assert.ok(screen.includes("flexWrap:'wrap'"));
 assert.ok(screen.includes('refresh63:{height:46,width:46'));
 assert.ok(screen.includes('back63:{alignSelf:'));
});
test('v112 panel distinguishes saved plans from confirmed bookings',()=>{
 assert.ok(panel.includes('Saved ★ activities are plans, not bookings.'));
 assert.ok(panel.includes('No confirmed upcoming events · Saved plans are not bookings.'));
 assert.ok(panel.includes('NEXT UP · IN-APP REMINDER'));
 assert.ok(panel.includes('calendarEntries(joined,organized,saved)'));
 assert.ok(panel.includes('nextConfirmed.entry.activity.title'));
 assert.ok(panel.includes('onPress={()=>onOpen(nextConfirmed.entry.activity.id)}'));
});
test('v112 confirmed next event receives prominent navy card and truthful timing',()=>{
 assert.ok(panel.includes('YOUR SCHEDULE'));
 assert.ok(panel.includes('nextUp:{backgroundColor:AM108.ink'));
 assert.ok(panel.includes('nextUpTitle:{fontSize:20'));
 assert.ok(panel.includes('nextUpTiming:{fontSize:14'));
 assert.ok(panel.includes('displayEventTime(nextConfirmed.entry.activity.start_at)'));
});
test('v112 Month/Week remain both accessible and persisted per account',()=>{
 assert.ok(panel.includes("useState<'month'|'week'>('month')"));
 assert.ok(panel.includes("changeCalendarPreference61({viewMode:'month'})"));
 assert.ok(panel.includes("changeCalendarPreference61({viewMode:'week'})"));
 assert.ok(panel.includes('accessibilityLabel="Month calendar view"'));
 assert.ok(panel.includes('accessibilityLabel="Week calendar view"'));
 assert.ok(panel.includes('accessibilityState={{selected:viewMode==='));
 assert.ok(panel.includes('viewModes:{flexDirection:'));
 assert.ok(panel.includes('viewModeButton:{flex:1,minHeight:45'));
});
test('v112 selected day and month navigation keep their original callbacks',()=>{
 assert.ok(panel.includes('onMonthChange={month=>{setMonthKey(month);setSelectedKey(month+'));
 assert.ok(panel.includes('onSelectedDayChange63?.(month+'));
 assert.ok(panel.includes('onSelect={day=>jumpToDate(day)}'));
 assert.ok(panel.includes('onPress={()=>jumpToDate(day.key)}'));
 assert.ok(month.includes('onPress={()=>onSelect(day.key)}'));
 assert.ok(month.includes('onMonthChange?.(localDayKey(nextMonth).slice(0,7))'));
});
test('v112 month grid keeps month-local calendar cells with visible current day',()=>{
 assert.ok(month.includes('monthCalendarDays(month)'));
 assert.ok(month.includes('day.inMonth && <Pressable'));
 assert.ok(month.includes('isToday&&!isSelected&&styles.today'));
 assert.ok(month.includes('isSelected&&styles.selected'));
 assert.ok(month.includes('dayButton:{width:'));
 assert.ok(month.includes('minHeight:45'));
 assert.ok(month.includes('today:{borderWidth:1.5,borderColor:AM108.primary}'));
});
test('v112 day event and conflict badges use only actual validated day data',()=>{
 assert.ok(month.includes('dayCounts?.[day.key] ?? 0'));
 assert.ok(month.includes('const hasConflict=conflicts.has(day.key)'));
 assert.ok(month.includes("hasConflict ? '!' : count > 9 ? '9+' : String(count)"));
 assert.ok(month.includes('accessibilityHint={hasConflict'));
 assert.ok(month.includes('conflictDot'));
 assert.ok(month.includes('selectedCountDot'));
});
test('v112 compact week view still shows local day counts and overlaps',()=>{
 assert.ok(panel.includes('calendarWeekDays50(selectedKey)'));
 assert.ok(panel.includes('calendarDayAgenda48(entries,day.key)'));
 assert.ok(panel.includes('summary.overlapPairs>0'));
 assert.ok(panel.includes('summary.total>0'));
 assert.ok(panel.includes('onPress={()=>changeWeek(1)}'));
 assert.ok(panel.includes('onPress={()=>changeWeek(-1)}'));
});
test('v112 free slots remain optional and cannot invent availability',()=>{
 assert.ok(panel.includes('calendarFreeSlots56(entries,selectedKey,now)'));
 assert.ok(panel.includes('accessibilityLabel="Toggle suggested free time"'));
 assert.ok(panel.includes('showSuggestions62&&<>'));
 assert.ok(panel.includes('Saved ★ plans and other calendars do not block time.'));
 assert.ok(panel.includes('freeSlotButton56:{flexGrow:1,minWidth:95,minHeight:48'));
});
test('v112 event creation respects existing schedule rules and existing callback',()=>{
 assert.ok(panel.includes('calendarCreateAvailability55(selectedKey,now)'));
 assert.ok(panel.includes('accessibilityState={{disabled:!createAvailability.enabled}}'));
 assert.ok(panel.includes('disabled={!createAvailability.enabled}'));
 assert.ok(panel.includes('onPress={()=>onCreateOnDay(selectedKey)}'));
 assert.ok(panel.includes('createOnDayButton:{minHeight:48'));
});
test('v112 day layout retains Timeline, Cards and authorized chat shortcut',()=>{
 assert.ok(panel.includes("dayMode==='timeline' ? <DayTimelinePanel51"));
 assert.ok(panel.includes("dayMode==='cards'"));
 assert.ok(panel.includes('calendarChatEligible64(kind,activity,now)'));
 assert.ok(panel.includes('onOpenChat64'));
 assert.ok(panel.includes('onOpen(row.entry.activity.id)')||panel.includes('onOpen(activity.id)'));
});
test('v112 does not add network requests, account identifiers or GPS permissions',()=>{
 for(const s of [screen,panel,month]){
  assert.ok(!s.includes('expo-location'));
  assert.ok(!s.includes('requestForegroundPermissions'));
  assert.ok(!s.includes('axios'));
 }
 assert.ok(!month.includes('fetch('));
 assert.ok(!screen.includes('fetch('));
});
test('v112 new presentation source remains syntactically valid TypeScript',()=>{
 for(const [name,source] of [
  ['CalendarScreen63.tsx',screen],
  ['MyCalendarPanel46.tsx',panel],
  ['MonthCalendarGrid46.tsx',month],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
