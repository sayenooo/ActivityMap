import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groupMyEvents} from '../myEvents.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../CalendarScreen63.tsx');
const app=read('../App.tsx');
const mine=read('../MyEventsPanel.tsx');
const calendar=read('../MyCalendarPanel46.tsx');
const nav=read('../BottomTabs.tsx');
const organizer=read('../OrganizerPanel.tsx');

const start='2026-11-23T10:00:00+09:00';
const end='2026-11-23T12:00:00+09:00';
const event=(id,overrides={})=>({
  id,title:id,category:'Outdoor',location_name:'Sejong Campus',
  start_at:start,end_at:end,status:'ACTIVE',attendance_enabled:false,
  ...overrides,
});
const membership=(id,activity,overrides={})=>({
  activity_id:id,activity,left_at:null,attendance_status:'JOINED',
  checked_in_at:null,check_in_method:null,...overrides,
});

test('v63 standalone Calendar filters left memberships using existing authenticated grouping',()=>{
  const group=groupMyEvents([
    membership('active',event('active')),
    membership('left',event('left'),{left_at:'2026-11-18T09:00:00+09:00'}),
    membership('missing',null),
  ],Date.parse('2026-11-18T18:00:00+09:00'));
  assert.deepEqual(group.upcoming.map(row=>row.activity.id),['active']);
  assert.deepEqual(group.past,[]);
  assert.ok(screen.includes('groupMyEvents(participations,now)'));
  assert.ok(screen.includes('[...groups.upcoming,...groups.past]'));
  assert.ok(screen.includes('.map(row=>row.activity)'));
});

test('v63 keeps ended current memberships in calendar history',()=>{
  const older=event('ended',{
    start_at:'2026-11-10T10:00:00+09:00',
    end_at:'2026-11-10T12:00:00+09:00',
  });
  const group=groupMyEvents([
    membership('ended',older),
    membership('new',event('new')),
  ],Date.parse('2026-11-18T18:00:00+09:00'));
  assert.deepEqual(group.past.map(row=>row.activity.id),['ended']);
  assert.deepEqual(group.upcoming.map(row=>row.activity.id),['new']);
});

test('v63 two duplicate membership records never duplicate a calendar event',()=>{
  const group=groupMyEvents([
    membership('one',event('one')),
    membership('one',event('one')),
  ],Date.parse('2026-11-18T18:00:00+09:00'));
  assert.equal(group.upcoming.length,1);
});

test('v63 keeps signed-in organizer and saved events separate from joined membership data',()=>{
  assert.ok(screen.includes('organized:MyEventActivity[]'));
  assert.ok(screen.includes('saved:MyEventActivity[]'));
  assert.ok(screen.includes('joined={joined} organized={organized} saved={saved}'));
  assert.ok(app.includes('organized={calendarOrganizedFor===userId?organizedChats:[]}'));
  assert.ok(app.includes('saved={favoriteReady?items.filter(a=>favoriteIds.includes(a.id)):[]}'));
  assert.ok(app.includes('calendarOrganizedFor===userId'));
});

test('v63 primary My Events Calendar button opens dedicated page with back route',()=>{
  assert.ok(mine.includes('onOpenFullCalendar?:()=>void'));
  assert.ok(mine.includes('if(onOpenFullCalendar)onOpenFullCalendar();else setCalendarMode(true)'));
  assert.ok(mine.includes('Calendar ›'));
  assert.ok(app.includes("setScreen('calendar')"));
  assert.ok(app.includes("screen === 'calendar' && <CalendarScreen63"));
  assert.ok(app.includes("setScreen('joined');"));
  assert.ok(screen.includes('accessibilityLabel="Back to My Events"'));
  assert.ok(screen.includes('onPress={onBack}'));
});

test('v63 is a real route without adding an unreadable sixth bottom tab',()=>{
  assert.ok(app.includes("type AppScreen63=MainTab|'calendar'"));
  assert.ok(app.includes("useState<AppScreen63>('explore')"));
  assert.ok(app.includes("<BottomTabs active={screen==='calendar'?'joined':screen}"));
  assert.equal((nav.match(/key: '(explore|joined|chats|organize|profile)'/g)||[]).length,5);
  assert.ok(!nav.includes("{ key: 'calendar'"));
});

test('v63 Calendar reuses exact v46–v62 UI and v61 account preferences',()=>{
  assert.ok(screen.includes('import MyCalendarPanel46'));
  assert.ok(screen.includes('standalone63'));
  assert.ok(screen.includes('key={accountId} accountId={accountId}'));
  assert.ok(calendar.includes('loadCalendarSettings61(accountId)'));
  assert.ok(calendar.includes('WeekPlannerPanel60'));
  assert.ok(calendar.includes('DayTimelinePanel51'));
  assert.ok(calendar.includes('initialDuration61={duration61}'));
  assert.ok(calendar.includes('standalone63?:boolean'));
});

test('v63 refreshes real organizer rows both on My Events and Calendar entry',()=>{
  assert.ok(app.includes("(screen !== 'joined' && screen !== 'calendar')"));
  assert.ok(app.includes("api<Activity[]>('/me/organized', token)"));
  assert.ok(app.includes("api<Activity[]>('/me/organized',token),loadMine()"));
  assert.ok(screen.includes('accessibilityLabel="Refresh calendar"'));
  assert.ok(screen.includes('disabled={refreshing}'));
  assert.ok(screen.includes('onPress={onRefresh}'));
});

test('v63 cannot render stale organizer rows from a different account',()=>{
  assert.ok(app.includes('setOrganizedChats([]); setCalendarOrganizedFor(null)'));
  assert.ok(app.includes('sessionEpoch.current.isCurrent(generation)'));
  assert.ok(app.includes('organized={calendarOrganizedFor===userId?organizedChats:[]}'));
  assert.ok(app.includes('schedulesReady={calendarOrganizedFor===userId}'));
  assert.ok(screen.includes('schedulesReady={schedulesReady}'));
});

test('v63 opens details from calendar and returns to Calendar, not Explore',()=>{
  assert.ok(app.includes("openActivityDetails(activity,'calendar')"));
  assert.ok(app.includes("detailsOrigin === 'calendar' ? 'Back to Calendar'"));
  // Calendar remains the default Back destination unless this was a verified DM jump.
  const detailsBack=app.slice(
    app.indexOf('onBack={() => {',app.indexOf('<ActivityDetailsPanel')),
    app.indexOf('onJoinLeave={joinLeaveSelectedActivity}',app.indexOf('<ActivityDetailsPanel')));
  assert.ok(detailsBack.includes('canReturnToPrivateChat88(directReturn88,userId,selected.id)'));
  assert.ok(detailsBack.includes('setSelected(null);'));
  assert.ok(detailsBack.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
  assert.ok(app.includes('function openActivityDetails(activity: Activity, origin: AppScreen63)'));
});

test('v63 creation from Calendar validates date and uses unpublished organizer intent',()=>{
  assert.ok(app.includes('onCreateOnDay={(dayKey,startMinutes)=>'));
  assert.ok(app.includes('calendarCreateDraft55(dayKey,Date.now(),startMinutes)'));
  assert.ok(app.includes('setCalendarCreateIntent55({'));
  assert.ok(app.includes('accountId:userId,dayKey,requestId:++calendarCreateSequence55.current'));
  assert.ok(app.includes("setScreen('organize')"));
  assert.ok(organizer.includes('Keep saved draft'));
});

test('v63 variable duration remains validated, scoped and explicitly reviewed',()=>{
  assert.ok(app.includes('onCreateWithDuration59={(dayKey,startMinutes,durationMinutes)=>'));
  assert.ok(app.includes('calendarCreateDraft55(dayKey,Date.now(),startMinutes,durationMinutes)'));
  assert.ok(app.includes('startMinutes,durationMinutes,'));
  assert.ok(app.includes('calendarOrganizedFor!==userId||!prepared'));
  assert.ok(organizer.includes('calendarCreateIntent.durationMinutes'));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
});

test('v63 opening Calendar does not directly publish or create any event',()=>{
  assert.ok(mine.includes('onOpenFullCalendar'));
  assert.ok(app.includes("screen === 'calendar' && <CalendarScreen63"));
  for(const src of [screen,mine.slice(mine.indexOf('const [calendarMode'),mine.indexOf('const [filter'))]){
    for(const forbidden of ['/activities/create','createActivity(', 'POST','fetch(']){
      assert.ok(!src.includes(forbidden),forbidden);
    }
  }
});

test('v63 dedicated Calendar adds no third-party SDK or new permission',()=>{
  for(const src of [screen]){
    for(const forbidden of ['fetch(', 'SecureStore','setItemAsync','setInterval(',
      'setTimeout(', 'expo-calendar','expo-location','expo-notifications',
      'Linking','AsyncStorage']){
      assert.equal(src.includes(forbidden),false,forbidden);
    }
  }
});

test('v63 My Events remains full list with chat, quick actions, search and filters',()=>{
  assert.ok(mine.includes('searchMyEvents(groups[filter], query)'));
  assert.ok(mine.includes('canOpenMyEventChat(p, now)'));
  assert.ok(mine.includes('openMyEventQuickAction'));
  assert.ok(mine.includes('onOpenChat(p)'));
  assert.ok(mine.includes('Upcoming'));
  assert.ok(mine.includes('Today'));
  assert.ok(mine.includes('Past'));
});

test('v63 selected day persists across calendar/details route only in signed-in session',()=>{
  assert.ok(app.includes('calendarDay63,setCalendarDay63'));
  assert.ok(app.includes('initialSelectedDay63={calendarDay63?.accountId===userId?calendarDay63.dayKey:null}'));
  assert.ok(app.includes('onSelectedDayChange63={dayKey=>setCalendarDay63({accountId:userId,dayKey})}'));
  assert.ok(screen.includes('initialSelectedDay63={initialSelectedDay63}'));
  assert.ok(screen.includes('onSelectedDayChange63={onSelectedDayChange63}'));
  assert.ok(calendar.includes('onSelectedDayChange63?.(day)'));
  assert.ok(calendar.includes("onSelectedDayChange63?.(month+'-01')"));
});

test('v63 date is not stored persistently and is cleared on account switch',()=>{
  assert.ok(app.includes('setOrganizedChats([]); setCalendarOrganizedFor(null); setCalendarDay63(null)'));
  assert.ok(calendar.includes('initialSelectedDay63??localDayKey(Date.now())'));
  assert.ok(!read('../calendarPreferences61.ts').includes('selectedDayKey'));
  assert.ok(screen.includes('key={accountId} accountId={accountId}'));
});
