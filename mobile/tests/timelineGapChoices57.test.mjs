import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarEntries,localDayKey} from '../activityMapCalendar46.ts';
import {buildDayTimeline51} from '../calendarDayTimeline51.ts';
import {timelineGapChoices57} from '../timelineGapChoices57.ts';
import {calendarCreateDraft55} from '../calendarCreate55.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../timelineGapChoices57.ts');
const panel=read('../DayTimelinePanel51.tsx');
const parent=read('../MyCalendarPanel46.tsx');
const app=read('../App.tsx');
const organizer=read('../OrganizerPanel.tsx');
const now=(day,hour,minute=0)=>new Date(2026,10,day,hour,minute).getTime();
const key=day=>localDayKey(now(day,12));
const activity=(id,day,begin,end,status='ACTIVE')=>({
  id,title:'Event '+id,location_name:'Campus',status,
  start_at:new Date(2026,10,day,begin).toISOString(),
  end_at:new Date(2026,10,day,end).toISOString(),
});
const gaps=(joined=[],organized=[],saved=[],day=20)=>
  buildDayTimeline51(calendarEntries(joined,organized,saved),key(day)).rows
    .filter(row=>row.type==='gap');
const starts=(gap,day=20,current=now(18,12))=>
  timelineGapChoices57(gap,key(day),current).map(choice=>choice.startMinutes);

test('v57 tapping a completely free day offers 25 half-hour start times',()=>{
  const rows=gaps();
  assert.equal(rows.length,1);
  const choices=timelineGapChoices57(rows[0],key(20),now(18,12));
  assert.equal(choices.length,25);
  assert.equal(choices[0].timeLabel,'08:00–10:00');
  assert.equal(choices.at(-1).timeLabel,'20:00–22:00');
  assert.equal(choices[0].startMinutes,480);
  assert.equal(choices.at(-1).startMinutes,1200);
});

test('v57 candidate starts stay entirely inside the real free gap',()=>{
  const rows=gaps([activity('breakfast',20,9,11)]);
  assert.deepEqual(rows.map(row=>row.timeLabel),['08:00–09:00','11:00–22:00']);
  assert.deepEqual(starts(rows[0]),[]);
  const choices=timelineGapChoices57(rows[1],key(20),now(18,12));
  assert.equal(choices[0].startMinutes,660);
  for(const item of choices){
    assert.ok(Date.parse(item.startAt)>=rows[1].startMs);
    assert.ok(Date.parse(item.endAt)<=rows[1].endMs);
    assert.equal(Date.parse(item.endAt)-Date.parse(item.startAt),7200000);
  }
});

test('v57 adjacent 14:00 end permits a 14:00 start',()=>{
  const rows=gaps([activity('lunch',20,12,14)]);
  const afternoon=rows.find(item=>item.timeLabel.startsWith('14:00'));
  assert.ok(afternoon);
  assert.equal(starts(afternoon)[0],840);
});

test('v57 no phantom starts if a free gap is shorter than two hours',()=>{
  const rows=gaps([activity('one',20,9,11),activity('two',20,12,22)]);
  assert.deepEqual(rows.map(row=>row.timeLabel),['08:00–09:00','11:00–12:00']);
  for(const row of rows)assert.deepEqual(starts(row),[]);
});

test('v57 saved plans remain displayed but do not block a timeline slot',()=>{
  const rows=gaps([],[],[activity('star',20,8,22)]);
  assert.equal(rows.length,1);
  assert.equal(starts(rows[0]).length,25);
});

test('v57 cancelled or completed activities do not manufacture a booking',()=>{
  const rows=gaps([
    activity('cancel',20,8,22,'CANCELLED'),
    activity('complete',20,8,22,'COMPLETED'),
  ]);
  assert.equal(rows.length,1);
  assert.equal(starts(rows[0]).length,25);
});

test('v57 overlapping active joined and organizer events merge for available starts',()=>{
  const rows=gaps([activity('j',20,9,12)],[activity('o',20,11,14)]);
  const right=rows.find(item=>item.timeLabel.startsWith('14:00'));
  assert.ok(right);
  const available=starts(right);
  assert.ok(available.every(min=>min>=840));
  assert.equal(available[0],840);
});

test('v57 previous-day overnight active event blocks next-morning choices',()=>{
  const overnight={id:'overnight',status:'ACTIVE',
    start_at:new Date(2026,10,19,22).toISOString(),
    end_at:new Date(2026,10,20,10).toISOString()};
  const rows=gaps([overnight]);
  assert.equal(rows.length,1);
  assert.equal(rows[0].timeLabel,'10:00–22:00');
  assert.equal(starts(rows[0])[0],600);
});

test('v57 same-day ten-minute buffer removes elapsed and near-future starts',()=>{
  const rows=gaps([],[],[],18);
  const choices=timelineGapChoices57(rows[0],key(18),now(18,16,56));
  assert.ok(choices.length>0);
  assert.equal(choices[0].startMinutes,1050);
  assert.ok(choices.every(item=>Date.parse(item.startAt)>now(18,17,6)));
});

test('v57 day past deadline and day beyond 14 days have no choices',()=>{
  const oldDay=gaps([],[],[],17);
  assert.deepEqual(timelineGapChoices57(oldDay[0],key(17),now(18,12)),[]);
  const farDay=gaps([],[],[],30);
  assert.deepEqual(timelineGapChoices57(farDay[0],key(30),now(15,7)),[]);
  assert.deepEqual(timelineGapChoices57(farDay[0],key(30),now(18,12)).length>0,true);
});

test('v57 malformed gap and invalid selected date are safely rejected',()=>{
  const row=gaps()[0];
  assert.deepEqual(timelineGapChoices57(row,'2026-02-30',now(18,12)),[]);
  assert.deepEqual(timelineGapChoices57(row,'nope',now(18,12)),[]);
  assert.deepEqual(timelineGapChoices57({...row,startMs:NaN},key(20),now(18,12)),[]);
  assert.deepEqual(timelineGapChoices57({...row,endMs:row.startMs},key(20),now(18,12)),[]);
  assert.deepEqual(timelineGapChoices57(null,key(20),now(18,12)),[]);
  assert.deepEqual(timelineGapChoices57(row,key(20),NaN),[]);
});

test('v57 start choices match the existing secure v55-v56 draft builder exactly',()=>{
  const rows=gaps();
  const choices=timelineGapChoices57(rows[0],key(20),now(18,12));
  for(const choice of choices){
    const prepared=calendarCreateDraft55(key(20),now(18,12),choice.startMinutes);
    assert.ok(prepared);
    assert.equal(prepared.startAt,choice.startAt);
    assert.equal(prepared.endAt,choice.endAt);
  }
});

test('v57 chooses local wall-clock half-hour slots without inventing time',()=>{
  const rows=gaps();
  const choices=timelineGapChoices57(rows[0],key(20),now(18,12));
  for(const slot of choices){
    assert.equal(slot.startMinutes%30,0);
    const date=new Date(slot.startAt);
    assert.equal(date.getHours()*60+date.getMinutes(),slot.startMinutes);
  }
});

test('v57 gap is expandable and its chips are clickable, no nested pressable controls',()=>{
  assert.ok(panel.includes('accessibilityLabel={`Choose start time in free gap ${row.timeLabel}`}'));
  assert.ok(panel.includes('setExpandedGap(current=>current===row.startMs?null:row.startMs)'));
  assert.ok(panel.includes('choices.slice(safePage*6,safePage*6+6).map('));
  assert.ok(panel.includes('onPress={()=>onCreateAt?.(choice.startMinutes)}'));
  assert.ok(panel.includes('Create activity at ${choice.timeLabel}'));
  // The gap toggle must close before sibling time-slot options begin.
  // Ignore whitespace/formatting: JSX indentation is not a UI behavior.
  assert.match(panel,
    /<\/Pressable>\s*\{expanded&&choices\.length>0&&\s*<View style=\{styles\.gapOptions57\}>/);
});

test('v57 six-item pagination stays within available 30-minute choices',()=>{
  assert.ok(panel.includes('Math.ceil(choices.length/6)'));
  assert.ok(panel.includes('const safePage=Math.min(slotPage,Math.max(0,pageCount-1))'));
  assert.ok(panel.includes('Earlier start times'));
  assert.ok(panel.includes('Later start times'));
  assert.ok(panel.includes('setSlotPage(0)'));
  assert.ok(panel.includes('current+1'));
});

test('v57 never enables an unsupported time without a loaded account schedule',()=>{
  assert.ok(panel.includes('const canPick=schedulesReady&&!!onCreateAt'));
  assert.ok(panel.includes('disabled={choices.length===0}'));
  assert.ok(panel.includes('Checking organizer schedule'));
  assert.ok(parent.includes('now={now} schedulesReady={schedulesReady}'));
  assert.ok(parent.includes('minutes=>onCreateOnDay(selectedKey,minutes)'));
  assert.ok(app.includes('calendarSchedulesReady={calendarOrganizedFor===userId}'));
});

test('v57 preserves event details, month and week and v54 draft protection',()=>{
  assert.ok(panel.includes('onPress={()=>onOpen(row.entry.activity.id)}'));
  assert.ok(panel.includes('row.entry.kind===\'saved\''));
  assert.ok(parent.includes("dayMode==='timeline' ? <DayTimelinePanel51"));
  assert.ok(parent.includes("dayMode==='cards'"));
  assert.ok(parent.includes("viewMode==='month'"));
  assert.ok(parent.includes('calendarWeekDays50(selectedKey)'));
  assert.ok(organizer.includes('Keep saved draft'));
  assert.ok(organizer.includes('organizerDraftStore54.clear(accountId).then('));
  assert.ok(organizer.includes('findOrganizerScheduleConflicts52('));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
});

test('v57 helper does not add server calls, third-party calendar permissions or storage',()=>{
  for(const forbidden of ['fetch(', 'SecureStore', 'setItemAsync',
    'expo-calendar','expo-location','/me/organized','Linking'])
    assert.equal(helper.includes(forbidden),false,forbidden);
});
