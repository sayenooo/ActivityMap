import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { myEventQuickActions } from '../myEventQuickActions44.ts';
import { groupMyEvents } from '../myEvents.ts';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const panel = read('../MyEventsPanel.tsx');
const helper = read('../myEventQuickActions44.ts');
const types = read('../myEvents.ts');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const now = Date.parse('2026-11-18T10:00:00Z');
const event = (changes={})=>({
  id:'11111111-1111-4111-8111-111111111111',
  title:'Lacrosse & Friends',category:'Sports',
  location_name:'Sejong campus',latitude:37.5503,longitude:127.0731,
  start_at:'2026-11-19T09:00:00Z',end_at:'2026-11-19T11:00:00Z',
  status:'ACTIVE',attendance_enabled:false,...changes
});
const member=(activity,changes={})=>({
  activity_id:activity.id,activity,left_at:null,attendance_status:'JOINED',
  checked_in_at:null,check_in_method:null,...changes
});

test('Quick Actions v44.0 builds valid directions and calendar draft links',()=>{
  const links=myEventQuickActions(event(),now);
  assert.equal(links.directionsUrl,
    'https://www.google.com/maps/dir/?api=1&destination=37.5503%2C127.0731');
  assert.ok(links.calendarUrl?.startsWith('https://calendar.google.com/calendar/render?action=TEMPLATE&'));
  const draft=new URL(links.calendarUrl);
  assert.equal(draft.searchParams.get('text'),'Lacrosse & Friends');
  assert.equal(draft.searchParams.get('location'),'Sejong campus');
  assert.equal(draft.searchParams.get('dates'),'20261119T090000Z/20261119T110000Z');
});

test('Calendar can appear without a usable pin; directions must never be fabricated',()=>{
  const absent=myEventQuickActions(event({latitude:null,longitude:null}),now);
  assert.equal(absent.directionsUrl,null);
  assert.ok(absent.calendarUrl);
  for(const coords of [{latitude:91,longitude:127},{latitude:37,longitude:181},
    {latitude:'37.5',longitude:127},{latitude:Infinity,longitude:127},
    {latitude:NaN,longitude:NaN}]) {
    assert.equal(myEventQuickActions(event(coords),now).directionsUrl,null);
  }
});

test('Past, expired, cancelled and completed events get no quick actions',()=>{
  const ended=event({start_at:'2026-11-18T08:00:00Z',end_at:'2026-11-18T10:00:00Z'});
  for(const item of [ended,event({status:'CANCELLED'}),event({status:'COMPLETED'}),
    event({end_at:'invalid'}),null,undefined]) {
    assert.deepEqual(myEventQuickActions(item,now),{directionsUrl:null,calendarUrl:null});
  }
  assert.deepEqual(myEventQuickActions(event(),NaN),{directionsUrl:null,calendarUrl:null});
});

test('Ongoing activity still offers actions while its end is in the future',()=>{
  const ongoing=event({start_at:'2026-11-18T09:00:00Z',end_at:'2026-11-18T11:00:00Z'});
  const links=myEventQuickActions(ongoing,now);
  assert.ok(links.directionsUrl);
  assert.ok(links.calendarUrl);
});

test('External URLs exclude account data and protect query string parameters',()=>{
  const links=myEventQuickActions(event({
    title:'a&origin=private',location_name:'Campus?token=secret',
    organizer_id:'organizer-secret',user_email:'hidden@example.com',
  }),now);
  assert.equal(links.directionsUrl?.includes('origin='),false);
  assert.equal(links.directionsUrl?.includes('secret'),false);
  assert.equal(links.calendarUrl?.includes('organizer-secret'),false);
  assert.equal(links.calendarUrl?.includes('hidden@example.com'),false);
  const draft=new URL(links.calendarUrl);
  assert.equal(draft.searchParams.get('action'),'TEMPLATE');
  assert.equal(draft.searchParams.has('origin'),false);
  assert.equal(draft.searchParams.has('token'),false);
});

test('Only already joined rows offer live buttons in My Events view',()=>{
  const joined=member(event());
  const left=member(event({id:'left'}),{left_at:'2026-11-17T10:00:00Z'});
  const past=member(event({id:'past',start_at:'2026-11-16T09:00:00Z',end_at:'2026-11-16T11:00:00Z'}));
  const groups=groupMyEvents([joined,left,past],now);
  assert.deepEqual(groups.upcoming.map(row=>row.activity_id),[joined.activity_id]);
  assert.deepEqual(groups.past.map(row=>row.activity_id),[past.activity_id]);
  assert.ok(myEventQuickActions(groups.upcoming[0].activity,now).directionsUrl);
  assert.deepEqual(myEventQuickActions(groups.past[0].activity,now),
    {directionsUrl:null,calendarUrl:null});
});

test('Buttons are separate from Details and chat, and render only for valid links',()=>{
  assert.ok(panel.includes('My Events Quick Actions v44.0'));
  assert.ok(panel.includes('const quick = myEventQuickActions(activity, now)'));
  assert.ok(panel.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(panel.includes('onPress={() => onOpenChat(p)}'));
  assert.ok(panel.includes('const canChat = chatEnabled && canOpenMyEventChat(p, now)'));
  // v87 extends this same row with Invite friend; do not slice at the old exact condition.
  const start=panel.indexOf('{(quick.directionsUrl || quick.calendarUrl');
  const end=panel.indexOf('        <View style={styles.actions}>',start);
  assert.ok(start>=0&&end>start,'Quick Actions must precede separate Details/Chat actions');
  const actions=panel.slice(start,end);
  assert.ok(actions.includes('quick.directionsUrl || quick.calendarUrl'));
  assert.ok(actions.includes('Directions to event:'));
  assert.ok(actions.includes('Add event to Google Calendar:'));
  assert.ok(actions.includes("onPress={() => void openMyEventQuickAction(activity, 'directions')}"));
  assert.ok(actions.includes("onPress={() => void openMyEventQuickAction(activity, 'calendar')}"));
  assert.ok(actions.includes('disabled={busy}'));
});

test('Tap-time revalidation and failure handling do not silently save anything',()=>{
  assert.ok(panel.includes('const links = myEventQuickActions(activity, Date.now())'));
  assert.ok(panel.includes('if (busy) return;'));
  assert.ok(panel.includes('if (!url) {'));
  assert.ok(panel.includes('await Linking.openURL(url)'));
  assert.ok(panel.includes("kind === 'directions' ? 'Could not open maps' : 'Could not open calendar'"));
  assert.ok(panel.includes('An external calendar draft requires user review'));
  assert.ok(!panel.includes('requestCalendarPermissionsAsync'));
});

test('No added permissions, backend calls, new dependencies, or private data',()=>{
  assert.ok(helper.includes("import { calendarDraftUrlForActivity } from './activityCalendar.ts'"));
  assert.ok(helper.includes("import { directionsUrlForActivity } from './activityDirections.ts'"));
  assert.ok(types.includes('latitude?: number | null'));
  assert.ok(types.includes('longitude?: number | null'));
  for(const prohibited of ['fetch(','expo-location','expo-calendar','SecureStore','userId','access_token','refresh_token']) {
    assert.ok(!helper.includes(prohibited),prohibited);
  }
  assert.ok(!panel.includes('expo-location'));
  assert.ok(!panel.includes('expo-calendar'));
  assert.ok(launcher.includes("$expectedQuickActions44Marker = 'My Events Quick Actions v44.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MY EVENTS QUICK ACTIONS'));
});
