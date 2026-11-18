import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries,localDayKey} from '../activityMapCalendar46.ts';
import {buildDayTimeline51} from '../calendarDayTimeline51.ts';
import {calendarVisibleDayRows62,calendarVisibleEventCount62}
  from '../calendarCompact62.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../calendarCompact62.ts');
const panel=read('../DayTimelinePanel51.tsx');
const parent=read('../MyCalendarPanel46.tsx');
const weekly=read('../WeekPlannerPanel60.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');
const when=(day,hour,minute=0)=>new Date(2026,10,day,hour,minute).toISOString();
const day=day=>localDayKey(new Date(2026,10,day,12));
const item=(id,dayNum,start,end,status='ACTIVE')=>({
  id,title:id,status,location_name:'Sejong',
  start_at:when(dayNum,start),end_at:when(dayNum,end),
});
const make=(joined=[],organized=[],saved=[],dayNum=20)=>
  buildDayTimeline51(calendarEntries(joined,organized,saved),day(dayNum));

test('v62 compact mode defaults to actual event rows instead of all free gaps',()=>{
  const timeline=make([item('one',20,9,10),item('two',20,12,13)]);
  assert.equal(calendarVisibleDayRows62(timeline).length,2);
  assert.ok(calendarVisibleDayRows62(timeline).every(row=>row.type==='event'));
  assert.equal(calendarVisibleDayRows62(timeline,true).length,5);
});

test('v62 empty confirmed calendar does not manufacture event cards',()=>{
  const timeline=make();
  assert.equal(timeline.rows.length,1);
  assert.deepEqual(calendarVisibleDayRows62(timeline),[]);
  assert.equal(calendarVisibleEventCount62(timeline),0);
  assert.deepEqual(calendarVisibleDayRows62(timeline,true),timeline.rows);
});

test('v62 saved tentative events stay in the compact event list',()=>{
  const timeline=make([],[],[item('star',20,11,12)]);
  const rows=calendarVisibleDayRows62(timeline);
  assert.equal(rows.length,1);
  assert.equal(rows[0].entry.kind,'saved');
  assert.equal(timeline.unbookedMinutes,840);
});

test('v62 completed events remain visible but never block planning',()=>{
  const timeline=make([item('done',20,9,12,'COMPLETED')]);
  assert.equal(timeline.bookedCount,0);
  assert.equal(calendarVisibleEventCount62(timeline),1);
  assert.equal(calendarVisibleDayRows62(timeline)[0].entry.activity.status,'COMPLETED');
  assert.equal(timeline.unbookedMinutes,840);
});

test('v62 organizer + joined + saved display as distinct events',()=>{
  const timeline=make(
    [item('joined',20,9,10)],
    [item('organized',20,12,14)],
    [item('saved',20,16,17)]);
  assert.deepEqual(calendarVisibleDayRows62(timeline).map(row=>row.entry.kind),
    ['joined','organized','saved']);
  assert.equal(calendarVisibleEventCount62(timeline),3);
});

test('v62 overnight event appears on its following date',()=>{
  const overnight={...item('night',19,23,23),end_at:when(20,10)};
  const timeline=make([overnight],[],[],20);
  const rows=calendarVisibleDayRows62(timeline);
  assert.equal(rows.length,1);
  assert.equal(rows[0].timeLabel,'00:00–10:00');
  assert.equal(rows[0].continuesFromPrevious,true);
});

test('v62 original chronological gap order is preserved when expanded',()=>{
  const timeline=make([item('morning',20,10,11),item('later',20,15,16)]);
  const all=calendarVisibleDayRows62(timeline,true);
  assert.deepEqual(all,timeline.rows);
  assert.ok(all.some(row=>row.type==='gap'));
  assert.ok(all.some(row=>row.type==='event'));
});

test('v62 presentation filters never mutate source entries or rows',()=>{
  const timeline=make([item('gym',20,9,10)],[],
    [item('bookmark',20,12,13)]);
  const before=timeline.rows.map(row=>row.type==='event'?
    row.entry.activity.id:row.timeLabel);
  const compact=calendarVisibleDayRows62(timeline);
  compact.reverse();
  const expanded=calendarVisibleDayRows62(timeline,true);
  expanded.reverse();
  assert.deepEqual(timeline.rows.map(row=>row.type==='event'?
    row.entry.activity.id:row.timeLabel),before);
});

test('v62 invalid timeline references produce empty visible arrays',()=>{
  assert.deepEqual(calendarVisibleDayRows62(null),[]);
  assert.deepEqual(calendarVisibleDayRows62({rows:null}),[]);
  assert.equal(calendarVisibleEventCount62(null),0);
});

test('v62 day focus defaults to Plan time, one primary panel at a time',()=>{
  assert.ok(panel.includes("useState<'plan'|'events'>('plan')"));
  assert.ok(panel.includes("dayFocus62==='plan'?<CalendarHourGrid58"));
  assert.ok(panel.includes('<View style={styles.agenda62}>'));
  assert.ok(panel.includes('onPress={()=>setDayFocus62(\'plan\')}'));
  assert.ok(panel.includes('onPress={()=>setDayFocus62(\'events\')}'));
  assert.ok(panel.includes('accessibilityRole="tablist"'));
  assert.ok(panel.includes('accessibilityState={{selected:dayFocus62===\'plan\'}}'));
  assert.ok(panel.includes('accessibilityState={{selected:dayFocus62===\'events\'}}'));
});

test('v62 event list has optional original v57 gap picker, not deleted',()=>{
  assert.ok(panel.includes('calendarVisibleDayRows62(timeline,showFreeGaps62)'));
  assert.ok(panel.includes('setShowFreeGaps62(value=>!value)'));
  assert.ok(panel.includes('Show free gaps in event timeline'));
  assert.ok(panel.includes('timelineGapChoices57(row,dayKey,now)'));
  assert.ok(panel.includes('choices.slice(safePage*6,safePage*6+6).map('));
  assert.ok(panel.includes('onPress={()=>onCreateAt?.(choice.startMinutes)}'));
  assert.ok(panel.includes('setSlotPage(0)'));
});

test('v62 event cards keep detail links, saved labels, overlaps and overnight notes',()=>{
  assert.ok(panel.includes('onPress={()=>onOpen(row.entry.activity.id)}'));
  assert.ok(panel.includes("row.entry.kind==='saved'"));
  assert.ok(panel.includes('overlapIds.includes(row.entry.activity.id)'));
  assert.ok(panel.includes('Continues from the previous day'));
  assert.ok(panel.includes('Continues into the next day'));
  assert.ok(panel.includes('Not registered · Open details to join'));
});

test('v62 compact summary counts actual events and avoids false external availability',()=>{
  assert.ok(panel.includes('calendarVisibleEventCount62(timeline)'));
  assert.ok(panel.includes('timelineDuration51(timeline.unbookedMinutes)'));
  assert.ok(panel.includes('Your other calendars and commitments'));
  assert.ok(panel.includes('No events on this day'));
});

test('v62 suggested free time is collapsed, accessible, and can be restored',()=>{
  assert.ok(parent.includes('const [showSuggestions62,setShowSuggestions62]=useState(false)'));
  assert.ok(parent.includes('accessibilityLabel="Toggle suggested free time"'));
  assert.ok(parent.includes('accessibilityState={{expanded:showSuggestions62}}'));
  assert.ok(parent.includes('setShowSuggestions62(value=>!value)'));
  assert.ok(parent.includes('{showSuggestions62&&<>'));
  assert.ok(parent.includes('freeSlots56.map(slot=>'));
  assert.ok(parent.includes('onPress={()=>onCreateOnDay(selectedKey,slot.startMinutes)}'));
});

test('v62 week accordion starts with selected day and can expand any other one',()=>{
  assert.ok(weekly.includes('useState<string|null>(selectedDayKey)'));
  assert.ok(weekly.includes('setExpandedDay62(selectedDayKey)'));
  assert.ok(weekly.includes('const dayExpanded62=expandedDay62===day.dayKey'));
  assert.ok(weekly.includes('setExpandedDay62(value=>value===day.dayKey?null:day.dayKey)'));
  assert.ok(weekly.includes('dayExpanded62&&<View style={styles.periodRow60}>'));
  assert.ok(weekly.includes('accessibilityState={{expanded:dayExpanded62}}'));
  assert.ok(weekly.includes('onSelectDay(day.dayKey)'));
});

test('v62 Week/Month, Cards/Timeline and shared saved duration remain unchanged',()=>{
  assert.ok(parent.includes("useState<'month'|'week'>('month')"));
  assert.ok(parent.includes("useState<'timeline'|'cards'>('timeline')"));
  assert.ok(parent.includes("dayMode==='timeline' ? <DayTimelinePanel51"));
  assert.ok(parent.includes("dayMode==='cards'"));
  assert.ok(parent.includes('initialDuration61={duration61}'));
  assert.ok(parent.includes('changeCalendarPreference61({duration:value})'));
  assert.ok(weekly.includes('onDurationChange61?.(option.minutes)'));
  assert.ok(panel.includes('onDurationChange61={onDurationChange61}'));
});

test('v62 all creation flows still rely on account-scoped protected drafts',()=>{
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes("calendarSchedulesReady={calendarOrganizedFor===userId}"));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes('calendarCreateIntent.durationMinutes'));
});

test('v62 compact presentation introduces no backend endpoints or device permissions',()=>{
  for(const source of [helper,panel,weekly]){
    for(const forbidden of ['fetch(', 'expo-calendar','expo-location',
      'expo-notifications','SecureStore','setInterval(', 'setTimeout(']){
      assert.equal(source.includes(forbidden),false,forbidden);
    }
  }
});
