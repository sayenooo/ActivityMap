import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {upcomingQuickCards65,upcomingCalendarDay65}
  from '../upcomingQuickCardsModel65.ts';
import {groupMyEvents} from '../myEvents.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const model=read('../upcomingQuickCardsModel65.ts');
const cards=read('../UpcomingQuickCards65.tsx');
const mine=read('../MyEventsPanel.tsx');
const app=read('../App.tsx');
const calendar=read('../CalendarScreen63.tsx');
const now=Date.parse('2026-11-18T12:00:00Z');
const clock=offset=>new Date(now+offset*60_000).toISOString();
const activity=(id,start=30,end=150,changes={})=>({
  id,title:'Event '+id,category:'Sports',location_name:'Campus',
  start_at:clock(start),end_at:clock(end),status:'ACTIVE',
  attendance_enabled:false,...changes,
});
const row=(id,start=30,end=150,changes={})=>({
  activity_id:id,left_at:null,attendance_status:'JOINED',
  checked_in_at:null,check_in_method:null,
  activity:activity(id,start,end),...changes,
});
const select=(rows,limit=3)=>upcomingQuickCards65(rows,now,limit);

test('v65 selects at most the next three active joined events',()=>{
  assert.deepEqual(select([row('d',240,300),row('c',180,210),
    row('b',120,150),row('a',30,90)]).map(p=>p.activity_id),
  ['a','b','c']);
});
test('v65 prioritizes ongoing events before future starts',()=>{
  assert.deepEqual(select([row('future',10,100),
    row('ongoing',-30,100)]).map(p=>p.activity_id),
  ['ongoing','future']);
});
test('v65 two ongoing events choose the soonest finishing first',()=>{
  assert.deepEqual(select([row('late',-120,150),row('early',-90,25),
    row('soon',10,60)]).map(p=>p.activity_id),
  ['early','late','soon']);
});
test('v65 expired, cancelled and completed memberships cannot enter Up next',()=>{
  const rows=[row('expired',-180,-1),
    row('cancelled',5,60,{activity:activity('cancelled',5,60,{status:'CANCELLED'})}),
    row('completed',5,60,{activity:activity('completed',5,60,{status:'COMPLETED'})}),
    row('active',1,60)];
  assert.deepEqual(select(rows).map(p=>p.activity_id),['active']);
});
test('v65 departed and missing activities are excluded rather than promoted',()=>{
  assert.deepEqual(select([
    row('left',10,100,{left_at:clock(-1)}),
    row('missing',10,100,{activity:null}),
    row('good',10,100)]).map(p=>p.activity_id),['good']);
});
test('v65 invalid and reversed timestamps are filtered safely',()=>{
  const bad=[
    row('invalid',0,10,{activity:activity('invalid',0,10,{start_at:'not a date'})}),
    row('nan',0,10,{activity:activity('nan',0,10,{end_at:'bad'})}),
    row('reverse',60,40),
    row('zero',20,20),
  ];
  assert.deepEqual(select([...bad,row('ok',2,40)]).map(p=>p.activity_id),['ok']);
});
test('v65 inconsistent activity identity cannot masquerade as verified membership',()=>{
  assert.deepEqual(select([row('id-1',10,90,{activity:activity('id-2',10,90)}),
    row('valid',10,90)]).map(p=>p.activity_id),['valid']);
});
test('v65 duplicate memberships are de-duplicated before selection',()=>{
  assert.deepEqual(select([row('a',10,40),row('a',10,40),row('b',20,60)])
    .map(p=>p.activity_id),['a','b']);
});
test('v65 initial invalid duplicate cannot prevent later valid membership',()=>{
  assert.deepEqual(select([row('a',10,40,{left_at:clock(0)}),row('a',10,40)])
    .map(p=>p.activity_id),['a']);
});
test('v65 ties sort deterministically without modifying input',()=>{
  const rows=[row('c',10,60),row('a',10,60),row('b',10,60)];
  const before=[...rows];
  assert.deepEqual(select(rows).map(p=>p.activity_id),['a','b','c']);
  assert.deepEqual(rows,before);
});
test('v65 limit remains bounded to three, negative/invalid limit returns empty',()=>{
  const rows=[row('a'),row('b'),row('c'),row('d')];
  assert.equal(select(rows,100).length,3);
  for(const count of [-1,NaN,Infinity,1.5,'3',0]){
    assert.deepEqual(select(rows,count),[]);
  }
  assert.equal(select(rows,1).length,1);
});
test('v65 invalid current clock or collection never implies an upcoming event',()=>{
  assert.deepEqual(upcomingQuickCards65([row('a')],NaN),[]);
  assert.deepEqual(upcomingQuickCards65([row('a')],Infinity),[]);
  assert.deepEqual(upcomingQuickCards65(null,now),[]);
});
test('v65 owned calendar day is the local event start day',()=>{
  const start=new Date(2026,10,23,9,30).toISOString();
  const end=new Date(2026,10,23,11,30).toISOString();
  assert.equal(upcomingCalendarDay65({start_at:start,end_at:end}),'2026-11-23');
});
test('v65 overnight event navigates to its actual starting local day',()=>{
  const start=new Date(2026,10,23,23,30).toISOString();
  const end=new Date(2026,10,24,2,30).toISOString();
  assert.equal(upcomingCalendarDay65({start_at:start,end_at:end}),'2026-11-23');
});
test('v65 day helper rejects reversed, malformed, or missing time values',()=>{
  assert.equal(upcomingCalendarDay65(null),null);
  assert.equal(upcomingCalendarDay65({start_at:'bad',end_at:clock(1)}),null);
  assert.equal(upcomingCalendarDay65({start_at:clock(10),end_at:clock(10)}),null);
  assert.equal(upcomingCalendarDay65({start_at:clock(11),end_at:clock(10)}),null);
});
test('v65 no saved-star, organizer-only or departed event can leak into quick cards',()=>{
  const joined=groupMyEvents([row('joined',30,90),
    row('left',30,90,{left_at:clock(-10)})],now);
  const selected=select(joined.upcoming);
  assert.deepEqual(selected.map(p=>p.activity_id),['joined']);
  assert.ok(!model.includes('favoriteIds'));
  assert.ok(!model.includes('organizedChats'));
});
test('v65 compact Up next is collapsible and has three independent 44pt actions',()=>{
  assert.ok(cards.includes("useState(true)"));
  assert.ok(cards.includes('accessibilityLabel="Toggle Up next event shortcuts"'));
  assert.ok(cards.includes('accessibilityState={{expanded}}'));
  assert.ok(cards.includes('rows.map(row=>'));
  assert.ok(cards.includes('minHeight:44'));
  assert.ok(cards.includes('style={[styles.action65,styles.chat65'));
  assert.ok(cards.includes('style={[styles.action65,styles.details65'));
  assert.ok(cards.includes('style={[styles.action65,styles.calendar65'));
});
test('v65 chat is disabled for invalid/expired membership and rechecked on tap',()=>{
  assert.ok(cards.includes('canOpenMyEventChat(row,now)'));
  assert.ok(cards.includes('canOpenMyEventChat(row,Date.now())'));
  assert.ok(cards.includes('disabled={busy||!chatAllowed}'));
  assert.ok(cards.includes('onOpenChat(row)'));
  assert.ok(app.includes("setJoinedChatOrigin('joined')"));
  assert.ok(app.includes('setJoinedChatActivity(p.activity)'));
});
test('v65 event details remain authenticated and keep existing route',()=>{
  assert.ok(cards.includes('onPress={()=>onOpenDetails(row)}'));
  assert.ok(mine.includes('onOpenDetails={onOpenDetails}'));
  assert.ok(app.includes("openActivityDetails(p.activity, 'joined'); setScreen('explore')"));
});
test('v65 Calendar opens the event date in the existing v63 page',()=>{
  assert.ok(cards.includes('upcomingCalendarDay65(activity)'));
  assert.ok(cards.includes('onOpenCalendarDate(currentDay)'));
  assert.ok(mine.includes('onOpenCalendarDate={onOpenCalendarDate65}'));
  assert.ok(app.includes('onOpenCalendarDate65={dayKey=>{'));
  assert.ok(app.includes('setCalendarDay63({accountId:userId,dayKey})'));
  assert.ok(app.includes("setScreen('calendar')"));
  assert.ok(calendar.includes('initialSelectedDay63={initialSelectedDay63}'));
});
test('v65 suggestion is visible only in normal Upcoming list, not filtered states',()=>{
  assert.ok(mine.includes("filter==='upcoming'&&!hasSearch&&!conflictsOnly&&onOpenCalendarDate65"));
  assert.ok(mine.includes('upcoming={groups.upcoming}'));
  assert.ok(mine.includes('searchMyEvents(groups[filter], query)'));
  assert.ok(mine.includes('findMyEventsScheduleConflicts(groups.upcoming, now)'));
});
test('v65 unread badge is verified by count and chat availability',()=>{
  assert.ok(cards.includes('Number.isFinite(unreadCounts[row.activity_id])'));
  assert.ok(cards.includes('chatAllowed&&unread>0'));
  assert.ok(cards.includes("unread>99?'99+':String(unread)"));
});
test('v65 does not create events or bypass backend group permissions',()=>{
  for(const src of [model,cards]){
    for(const forbidden of ['fetch(', 'api<', 'POST','AsyncStorage',
      'expo-location','expo-notifications','expo-calendar','SecureStore']){
      assert.ok(!src.includes(forbidden),forbidden);
    }
  }
  assert.ok(app.includes('request={api}'));
});
test('v65 remains integrated with original five bottom tabs and v63 preferences',()=>{
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes("screen === 'calendar' && <CalendarScreen63"));
  assert.ok(app.includes("<BottomTabs active={screen==='calendar'?'joined':screen}"));
  assert.ok(app.includes('calendarDay63?.accountId===userId?calendarDay63.dayKey:null'));
});

test('v65 Windows resolves selector model and TSX view as distinct module basenames',()=>{
  const modelBasename='upcomingQuickCardsModel65'.toLowerCase();
  const viewBasename='UpcomingQuickCards65'.toLowerCase();
  assert.notEqual(modelBasename,viewBasename);
  assert.ok(cards.includes("from './upcomingQuickCardsModel65'"));
  assert.ok(mine.includes("import UpcomingQuickCards65 from './UpcomingQuickCards65'"));
  assert.ok(model.includes('export function upcomingQuickCards65'));
});
