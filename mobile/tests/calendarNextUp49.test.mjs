import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calendarEntries } from '../activityMapCalendar46.ts';
import { nextConfirmedEvent49 } from '../calendarNextUp49.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const panel=read('../MyCalendarPanel46.tsx');
const parent=read('../MyEventsPanel.tsx');
const helper=read('../calendarNextUp49.ts');
const app=read('../App.tsx');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const now=Date.parse('2026-11-18T10:00:00Z');
const at=min=>new Date(now+min*60_000).toISOString();
const event=(id,startMin,endMin,overrides={})=>({
  id,title:'Event '+id,location_name:'Campus',
  start_at:at(startMin),end_at:at(endMin),status:'ACTIVE',...overrides,
});
const merged=(joined=[],organized=[],saved=[])=>calendarEntries(joined,organized,saved);

test('Next Up v49.0 prioritizes confirmed joined event before tentative saved plan',()=>{
  const entries=merged(
    [event('joined',60,150)],
    [event('organized',180,240)],
    [event('saved',5,60)]
  );
  const result=nextConfirmedEvent49(entries,now);
  assert.equal(result?.entry.activity.id,'joined');
  assert.equal(result?.entry.kind,'joined');
  assert.equal(result?.phase,'today');
  assert.equal(result?.timing,'Starts in 1h');
});

test('Saved plan alone cannot pretend that a booking exists',()=>{
  assert.equal(nextConfirmedEvent49(merged([],[],[event('favorite',5,70)]),now),null);
  assert.equal(nextConfirmedEvent49([],now),null);
});

test('An ongoing event is shown before a later upcoming commitment',()=>{
  const events=merged([event('later',15,90),event('active',-10,60)],[],[]);
  const result=nextConfirmedEvent49(events,now);
  assert.equal(result?.entry.activity.id,'active');
  assert.equal(result?.phase,'happening');
  assert.equal(result?.timing,'Happening now · ends in 1h');
});

test('When multiple events are ongoing, the one ending soonest is actionable first',()=>{
  const entries=merged([event('a',-40,70),event('b',-10,15)],[],[]);
  assert.equal(nextConfirmedEvent49(entries,now)?.entry.activity.id,'b');
  assert.equal(nextConfirmedEvent49(entries,now)?.timing,
    'Happening now · ends in 15 min');
});

test('A start in 30 minutes signals soon, while 31 min is a standard heads-up',()=>{
  const soon=nextConfirmedEvent49(merged([event('a',30,120)],[],[]),now);
  assert.equal(soon?.phase,'starting-soon');
  assert.equal(soon?.timing,'Starts soon · in 30 min');
  assert.equal(nextConfirmedEvent49(merged([event('b',31,120)],[],[]),now)?.phase,'today');
});

test('At one second before start, never falsely claim it has already begun',()=>{
  const start=new Date(now+1000).toISOString();
  const end=new Date(now+3600_000).toISOString();
  const rows=merged([{
    id:'a',title:'One second away',status:'ACTIVE',start_at:start,end_at:end
  }],[],[]);
  assert.equal(nextConfirmedEvent49(rows,now)?.timing,'Starts soon · in 1 min');
  assert.equal(nextConfirmedEvent49(rows,now+1000)?.phase,'happening');
});

test('Upcoming countdown formats hours, minutes and days without device timezone guesses',()=>{
  const rows=merged([],[
    event('late',24*60+90,24*60+180)
  ],[]);
  const next=nextConfirmedEvent49(rows,now);
  assert.equal(next?.phase,'upcoming');
  assert.equal(next?.timing,'Starts in 1d 1h');
  assert.equal(next?.entry.kind,'organized');
});

test('Cancelled, completed, expired and invalid events cannot trigger a reminder',()=>{
  const rows=merged([
    event('completed',10,60,{status:'COMPLETED'}),
    event('expired',-90,-1),
    event('bad',3,12,{start_at:'invalid'}),
    event('reversed',30,1)
  ],[],[]);
  assert.equal(nextConfirmedEvent49(rows,now),null);
  assert.equal(nextConfirmedEvent49(merged([event('good',5,40)],[],[]),NaN),null);
  assert.equal(nextConfirmedEvent49(merged([event('good',5,40)],[],[]),Infinity),null);
});

test('Two equally timed events choose deterministic ID as tie-breaker',()=>{
  const rows=merged(
    [event('beta',20,120),event('alpha',20,120)],[],[]);
  assert.equal(nextConfirmedEvent49(rows,now)?.entry.activity.id,'alpha');
});

test('Next Up uses local verified rows, on-tap event details and existing foreground time',()=>{
  assert.ok(helper.includes('Next Up v49.0'));
  assert.ok(parent.includes('saved={calendarSaved} now={now}'));
  assert.ok(parent.includes("participations, unreadCounts, now, busy, chatEnabled"));
  assert.ok(panel.includes('nextConfirmedEvent49(entries,now)'));
  assert.ok(panel.includes('NEXT UP · IN-APP REMINDER'));
  assert.ok(panel.includes('accessibilityLabel={'));
  assert.ok(panel.includes('onPress={()=>onOpen(nextConfirmed.entry.activity.id)}'));
  assert.ok(panel.includes('No confirmed upcoming events'));
  assert.ok(app.includes('const [discoveryNow, setDiscoveryNow] = useState(Date.now())'));
  assert.match(app,/if \(!isForeground\) return;\s*let timer:ReturnType<typeof setTimeout>;\s*function tick\(\)\{\s*const now=Date\.now\(\);setDiscoveryNow\(now\);\s*timer=setTimeout\(tick,nextDiscoveryDelay312\(items,now\)\);\s*\}\s*tick\(\);return\(\)=>clearTimeout\(timer\);/);
});

test('v49 is in-app only with no push, location, calendar permission or new backend API',()=>{
  for(const path of [helper,panel]) {
    for(const disallowed of ['fetch(', 'expo-notifications', 'expo-location',
      'expo-calendar', 'setTimeout(', 'SecureStore', 'AsyncStorage']) {
      assert.ok(!path.includes(disallowed),disallowed);
    }
  }
  assert.ok(launcher.includes("$expectedNextUpMarker = 'Next Up v49.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP NEXT UP'));
});
