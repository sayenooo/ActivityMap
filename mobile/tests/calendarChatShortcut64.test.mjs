import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendarChatEligible64} from '../calendarChatShortcut64.ts';
import {calendarEntries} from '../activityMapCalendar46.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../calendarChatShortcut64.ts');
const screen=read('../CalendarScreen63.tsx');
const calendar=read('../MyCalendarPanel46.tsx');
const timeline=read('../DayTimelinePanel51.tsx');
const app=read('../App.tsx');
const member=read('../MyEventsPanel.tsx');
const joined=read('../JoinedChatPanel.tsx');
const END=Date.parse('2026-11-18T13:00:00Z');
const event=(id,status='ACTIVE')=>({
  id,title:id,status,
  start_at:'2026-11-18T10:00:00Z',
  end_at:'2026-11-18T13:00:00Z',
  location_name:'Sejong',
});
const eligible=(kind,activity,at=END-1)=>calendarChatEligible64(kind,activity,at);

test('v64 confirmed joined activity has visible chat action while chat is in window',()=>{
  assert.equal(eligible('joined',event('j'),END-1),true);
  assert.equal(eligible('joined',event('j'),END),false);
  assert.equal(eligible('joined',event('j'),END+60_000),false);
});
test('v64 organizer can open a verified own event chat without joining own event',()=>{
  assert.equal(eligible('organized',event('o'),END-1),true);
  assert.equal(eligible('organized',event('o'),END),false);
  assert.equal(eligible('organized',event('o'),END+19*3600_000),false);
});
test('v64 unregistered Saved star cannot get chat access even while future',()=>{
  assert.equal(eligible('saved',event('s'),END-3600_000),false);
  assert.equal(eligible('saved',event('s'),END+3600_000),false);
});
test('v300 scheduled end cutoff is exclusive and exact, with no expiry rounding',()=>{
  const expiry=END;
  assert.equal(eligible('joined',event('a'),expiry-1),true);
  assert.equal(eligible('joined',event('a'),expiry),false);
  assert.equal(eligible('organized',event('a'),expiry+1),false);
});
test('v64 future joined event remains eligible if group chat is server-authorized',()=>{
  assert.equal(eligible('joined',event('a'),Date.parse('2026-11-18T09:00:00Z')),true);
});
test('v300 calendar rejects terminal events immediately',()=>{
  assert.equal(eligible('joined',event('a','COMPLETED')),false,
    'terminal status closes chat even before scheduled end');
  assert.equal(eligible('organized',event('a','COMPLETED'),END+20*3600_000),false);
  assert.equal(eligible('joined',event('a','CANCELLED')),false,
    'missing cancellation timestamp cannot imply chat availability');
  assert.equal(eligible('joined',event('a','wrong')),false);
  const cancellationTime=Date.parse('2026-11-17T08:00:00Z');
  const cancelled={...event('a','CANCELLED'),cancelled_at:new Date(cancellationTime).toISOString()};
  assert.equal(eligible('organized',cancelled,cancellationTime),false);
  assert.equal(eligible('organized',cancelled,cancellationTime+20*3600_000-1),false);
  assert.equal(eligible('organized',cancelled,cancellationTime+20*3600_000),false);
});
test('v64 invalid and reversed timestamps never advertise chat access',()=>{
  for(const activity of [
    {...event('a'),start_at:'invalid'},
    {...event('a'),end_at:'not-a-date'},
    {...event('a'),end_at:'2026-11-18T09:00:00Z'},
    {...event('a'),end_at:'2026-11-18T10:00:00Z'},
    null,undefined,
  ])assert.equal(eligible('joined',activity),false);
});
test('v64 invalid and nonfinite clock cannot open expired or unknown chats',()=>{
  for(const clock of [NaN,Infinity,-Infinity]){
    assert.equal(eligible('joined',event('a'),clock),false);
  }
});
test('v64 timezones compare absolute instants and do not assume Korean wall clock',()=>{
  const seoul={
    ...event('zone'),
    start_at:'2026-11-18T19:00:00+09:00',
    end_at:'2026-11-18T22:00:00+09:00',
  };
  assert.equal(eligible('organized',seoul,END-1),true);
  assert.equal(eligible('organized',seoul,END),false);
});
test('v64 source merging never promotes saved event over a verified joined row',()=>{
  const rows=calendarEntries([event('j')],[event('o')],[event('j'),event('s')]);
  assert.deepEqual(rows.map(row=>[row.activity.id,row.kind]),
    [['j','joined'],['o','organized'],['s','saved']]);
  assert.deepEqual(rows.map(row=>eligible(row.kind,row.activity)),
    [true,true,false]);
});
test('v64 cards offer separate accessible detail and chat buttons, not nested presses',()=>{
  assert.ok(calendar.includes('selectedEntries.map(({activity,kind})=><View key={activity.id}'));
  assert.ok(calendar.includes('onPress={()=>onOpen(activity.id)}'));
  assert.ok(calendar.includes('calendarChatEligible64(kind,activity,now)'));
  assert.ok(calendar.includes('onPress={()=>onOpenChat64(activity.id)}'));
  assert.ok(calendar.includes('accessibilityHint="Opens the existing server-authorized group chat"'));
  assert.ok(calendar.includes('style={styles.eventDetailButton64}'));
  assert.ok(calendar.includes('style={styles.chatShortcut64}'));
});
test('v64 timeline maintains the 2-column plan/time layout and separate chat action',()=>{
  assert.ok(timeline.includes('style={styles.eventActionColumn64}'));
  assert.ok(timeline.includes('calendarChatEligible64('));
  assert.ok(timeline.includes('row.entry.kind,row.entry.activity,now'));
  assert.ok(timeline.includes('onPress={()=>onOpen(row.entry.activity.id)}'));
  assert.ok(timeline.includes('onPress={()=>onOpenChat64(row.entry.activity.id)}'));
  assert.ok(timeline.includes('styles.eventCard,row.entry.kind'));
  assert.ok(timeline.includes('style={styles.chatShortcut64}'));
});
test('v64 full Calendar has direct Chats inbox shortcut but preserves My Events back',()=>{
  assert.ok(screen.includes('accessibilityLabel="Open Chats inbox"'));
  assert.ok(screen.includes('onPress={onOpenChats64}'));
  assert.ok(screen.includes('accessibilityLabel="Back to My Events"'));
  assert.ok(screen.includes('onPress={onBack}'));
  assert.ok(app.includes('onOpenChats64={()=>{'));
  assert.ok(app.includes("setScreen('chats')"));
  assert.ok(member.includes('My Events'));
});
test('v64 all calendar entry points share one optional in-app chat callback',()=>{
  assert.ok(screen.includes('onOpenChat64={onOpenChat64}'));
  assert.ok(calendar.includes('onOpenChat64={onOpenChat64}'));
  assert.ok(timeline.includes('onOpenChat64?:(id:string)=>void'));
});
test('v64 on-tap guard requires current signed-in membership or verified organizer feed',()=>{
  assert.ok(app.includes('onOpenChat64={activityId=>{'));
  assert.ok(app.includes('if(busy||!userId)return'));
  assert.ok(app.includes('row.activity_id===activityId&&row.left_at===null'));
  assert.ok(app.includes('calendarOrganizedFor===userId?'));
  assert.ok(app.includes('const activity=joined??organized'));
  assert.ok(app.includes('if(!activity||!kind||'));
  assert.ok(app.includes('calendarChatEligible64(kind,activity,Date.now())'));
});
test('v64 never sends the Saved favorite directly into group chat',()=>{
  const handler=app.slice(app.indexOf('onOpenChat64={activityId=>{'),
    app.indexOf('onCreateOnDay={(dayKey,startMinutes)=>'));
  assert.ok(!handler.includes('favoriteIds'));
  assert.ok(!handler.includes('items.find('));
  assert.ok(!handler.includes('api<'));
  assert.ok(!handler.includes('POST'));
});
test('v64 chat returns straight to Calendar without leaving selected day',()=>{
  assert.ok(app.includes("setJoinedChatOrigin('calendar')"));
  assert.ok(app.includes("setJoinedChatActivity(activity)"));
  assert.ok(app.includes("joinedChatOrigin === 'calendar' ? 'Back to Calendar'"));
  assert.ok(app.includes('onBack={() => setJoinedChatActivity(null)}'));
  assert.ok(app.includes("screen === 'calendar' && <CalendarScreen63"));
  assert.ok(app.includes('calendarDay63?.accountId===userId?calendarDay63.dayKey:null'));
});
test('v64 chat reuses the existing authorization in JoinedChatPanel, not a bypass',()=>{
  assert.ok(joined.includes('/chat-access'));
  assert.ok(joined.includes('token'));
  assert.ok(app.includes('request={api}'));
  assert.ok(app.includes("key={userId + ':' + joinedChatActivity.id}"));
});
test('v64 no new permissions or APIs are introduced for chat shortcut',()=>{
  for(const src of [helper,screen]){
    for(const forbidden of ['fetch(', 'axios', 'expo-calendar','expo-location',
      'expo-notifications', 'AsyncStorage','SecureStore','setTimeout(']){
      assert.equal(src.includes(forbidden),false,forbidden);
    }
  }
});
