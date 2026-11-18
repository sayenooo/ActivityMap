import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMyEventsScheduleConflicts } from '../myEventsScheduleConflicts45.ts';
import { groupMyEvents, searchMyEvents } from '../myEvents.ts';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const panel = read('../MyEventsPanel.tsx');
const helper = read('../myEventsScheduleConflicts45.ts');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const now = Date.parse('2026-11-18T00:00:00Z');
const iso = minutes => new Date(now + minutes * 60000).toISOString();
const event = (id,start,end,extra={}) => ({
  id, title:'Event '+id, category:'Sports', location_name:'Campus',
  start_at:iso(start), end_at:iso(end),status:'ACTIVE',
  attendance_enabled:false,...extra,
});
const member = (activity,extra={}) => ({
  activity_id:activity.id,activity,left_at:null,
  attendance_status:'JOINED',checked_in_at:null,check_in_method:null,...extra,
});
const analyze = rows => findMyEventsScheduleConflicts(groupMyEvents(rows,now).upcoming,now);

test('Schedule Conflicts v45.0 finds real overlaps and names both joined events',()=>{
  const a=member(event('a',60,120));
  const b=member(event('b',90,150));
  const result=analyze([b,a]);
  assert.equal(result.pairCount,1);
  assert.deepEqual([...result.eventIds].sort(),['a','b']);
  assert.deepEqual(result.overlappingTitles.get('a'),['Event b']);
  assert.deepEqual(result.overlappingTitles.get('b'),['Event a']);
});

test('Half-open event intervals allow back-to-back events without warning',()=>{
  const a=member(event('a',60,120));
  const b=member(event('b',120,150));
  const c=member(event('c',150,210));
  const result=analyze([a,b,c]);
  assert.equal(result.pairCount,0);
  assert.equal(result.eventIds.size,0);
  assert.equal(result.overlappingTitles.size,0);
});

test('Three-way overlap counts exact pairs but reports each affected event once',()=>{
  const rows=[member(event('a',60,180)),member(event('b',90,210)),
    member(event('c',120,150)),member(event('later',210,250))];
  const result=analyze(rows);
  assert.equal(result.pairCount,3);
  assert.deepEqual([...result.eventIds].sort(),['a','b','c']);
  assert.deepEqual(result.overlappingTitles.get('a'),['Event b','Event c']);
  assert.deepEqual(result.overlappingTitles.get('b'),['Event a','Event c']);
  assert.deepEqual(result.overlappingTitles.get('c'),['Event a','Event b']);
  assert.equal(result.overlappingTitles.has('later'),false);
});

test('A long event overlapping disjoint short events counts two real pairs',()=>{
  const rows=[member(event('long',60,240)),member(event('short1',90,120)),
    member(event('short2',180,210))];
  const r=analyze(rows);
  assert.equal(r.pairCount,2);
  assert.deepEqual([...r.eventIds].sort(),['long','short1','short2']);
  assert.deepEqual(r.overlappingTitles.get('long'),['Event short1','Event short2']);
  assert.deepEqual(r.overlappingTitles.get('short1'),['Event long']);
  assert.deepEqual(r.overlappingTitles.get('short2'),['Event long']);
});

test('Comparison uses absolute instants across midnight and different timezone offsets',()=>{
  const a=member(event('midnight',60,180));
  const b=member(event('zone',0,10,{
    start_at:'2026-11-18T10:30:00+09:00',
    end_at:'2026-11-18T11:15:00+09:00',
  }));
  const r=analyze([a,b]);
  assert.equal(r.pairCount,1);
  assert.deepEqual([...r.eventIds].sort(),['midnight','zone']);
});

test('Cancelled, completed, departed, ended and invalid schedules are excluded',()=>{
  const healthy=member(event('healthy',60,180));
  const cancelled=member(event('cancelled',70,100,{status:'CANCELLED'}));
  const done=member(event('done',70,100,{status:'COMPLETED'}));
  const left=member(event('left',70,100),{left_at:iso(10)});
  const past=member(event('past',-120,-60));
  const malformed=member(event('malformed',70,100,{start_at:'invalid'}));
  const reversed=member(event('reversed',180,60));
  const r=analyze([healthy,cancelled,done,left,past,malformed,reversed]);
  assert.equal(r.pairCount,0);
  assert.equal(r.eventIds.size,0);
});

test('Duplicate memberships cannot double count pair conflicts',()=>{
  const a=member(event('a',60,120));
  const b=member(event('b',90,150));
  assert.equal(analyze([a,b,a,b]).pairCount,1);
  const inconsistent={...a,activity_id:'wrong'};
  assert.equal(findMyEventsScheduleConflicts([inconsistent,b],now).pairCount,0);
});

test('Empty or invalid clock returns empty results without mutating member rows',()=>{
  const a=member(event('a',60,120));
  const b=member(event('b',70,130));
  const original=[a,b];
  const snapshot=original.slice();
  assert.equal(findMyEventsScheduleConflicts([],now).pairCount,0);
  assert.equal(findMyEventsScheduleConflicts([a,b],NaN).pairCount,0);
  assert.equal(analyze([a,b]).pairCount,1);
  assert.deepEqual(original,snapshot);
});

test('Conflicts are derived before search, so searching one partner retains its warning',()=>{
  const a=member(event('a',60,120,{title:'Lacrosse Training'}));
  const b=member(event('b',70,130,{title:'Yoga Session'}));
  const groups=groupMyEvents([a,b],now);
  const conflicts=findMyEventsScheduleConflicts(groups.upcoming,now);
  const filtered=searchMyEvents(groups.upcoming,'lacrosse');
  assert.deepEqual(filtered.map(x=>x.activity_id),['a']);
  assert.deepEqual(conflicts.overlappingTitles.get('a'),['Yoga Session']);
});

test('UI shows conflicts only in Upcoming and Today, with honest counts and badge',()=>{
  assert.ok(panel.includes('Schedule Conflicts v45.0'));
  assert.ok(panel.includes('findMyEventsScheduleConflicts(groups.upcoming, now)'));
  assert.ok(panel.includes("filter === 'past' ? 0"));
  assert.ok(panel.includes('conflicts.eventIds.has(row.activity_id)'));
  assert.ok(panel.includes('⚠ Schedule overlap'));
  assert.ok(panel.includes('conflicts.pairCount'));
  assert.ok(panel.includes('⚠ Time overlaps with {overlappingWith.join'));
  assert.ok(panel.includes("conflicts.overlappingTitles.get(p.activity_id)"));
  assert.ok(panel.includes('numberOfLines={2}'));
});

test('Accessible overlap filter combines with search and never changes tab totals',()=>{
  assert.ok(panel.includes("const visible = searchMyEvents(groups[filter], query)"));
  assert.ok(panel.includes('const shown = conflictFilterActive'));
  assert.ok(panel.includes('visible.filter(row => conflicts.eventIds.has(row.activity_id))'));
  assert.ok(panel.includes('!shown.length'));
  assert.ok(panel.includes('shown.map(p =>'));
  assert.ok(panel.includes("accessibilityLabel={conflictFilterActive ? 'Show all my events' : 'Show only overlapping events'}"));
  assert.ok(panel.includes('accessibilityState={{ selected: conflictFilterActive }}'));
  assert.ok(panel.includes('onPress={() => setConflictsOnly(current => !current)}'));
  assert.ok(panel.includes('{title} ({groups[key].length})'));
  assert.ok(panel.includes("accessibilityLabel=\"Clear my events search\""));
});

test('No conflicting events means no banner, and Chat/Details/Calendar remain intact',()=>{
  assert.ok(panel.includes("filter !== 'past' && conflictsInTab > 0"));
  assert.ok(panel.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(panel.includes('onPress={() => onOpenChat(p)}'));
  assert.ok(panel.includes('const quick = myEventQuickActions(activity, now)'));
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(panel.includes('const canChat = chatEnabled && canOpenMyEventChat(p, now)'));
});

test('Helper is pure, account-bound, and requires no new external permissions',()=>{
  assert.ok(helper.includes('Schedule Conflicts v45.0'));
  assert.ok(helper.includes("import type { MyEventParticipation, MyEventRow } from './myEvents.ts'"));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-calendar'));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('userId'));
  assert.ok(launcher.includes("$expectedScheduleConflictsMarker = 'Schedule Conflicts v45.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP SCHEDULE CONFLICTS'));
});
