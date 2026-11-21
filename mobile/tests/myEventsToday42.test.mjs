import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canOpenMyEventChat, groupMyEvents, isMyEventToday, myEventStatus } from '../myEvents.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../MyEventsPanel.tsx');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const now = Date.parse('2026-11-18T12:00:00Z');
const startLocal = new Date(now); startLocal.setHours(0,0,0,0);
const nextLocal = new Date(startLocal); nextLocal.setDate(nextLocal.getDate()+1);
const localMidnight = startLocal.getTime();
const nextMidnight = nextLocal.getTime();
function activity(id,start,end,overrides = {}) {
  return {
    id, title: 'Event '+id, category:'Sports', location_name:'Campus',
    start_at: new Date(start).toISOString(), end_at: new Date(end).toISOString(),
    status:'ACTIVE', attendance_enabled:true, ...overrides,
  };
}
function member(event,overrides = {}) {
  return { activity_id:event.id, activity:event,left_at:null,attendance_status:'JOINED',
    checked_in_at:null,check_in_method:null,...overrides };
}

test('Today Agenda v42.0 includes local-day upcoming events and currently ongoing events', () => {
  const afternoon = activity('afternoon',now+3600000,now+7200000);
  const overnight = activity('overnight',localMidnight-3600000,now+3600000);
  assert.equal(isMyEventToday(afternoon,now),true);
  assert.equal(isMyEventToday(overnight,now),true);
  assert.equal(isMyEventToday(activity('tomorrow',nextMidnight,nextMidnight+3600000),now),false);
  assert.equal(isMyEventToday(activity('ended',now-7200000,now-1),now),false);
});

test('Today uses device-local day boundaries, including midnight intersection', () => {
  assert.equal(isMyEventToday(activity('overnight',nextMidnight-1800000,
    nextMidnight+1800000),now),true);
  assert.equal(isMyEventToday(activity('at-next-day',nextMidnight,
    nextMidnight+3600000),now),false);
  assert.equal(isMyEventToday(activity('from-yesterday',localMidnight-7200000,
    localMidnight+1800000),now),false, 'already-ended yesterday event is excluded');
  assert.equal(isMyEventToday(activity('from-midnight',localMidnight,
    now+3600000),now),true);
});

test('Today does not invent activity membership or include cancelled and invalid events', () => {
  const ongoing=activity('good',now-3600000,now+3600000);
  assert.equal(isMyEventToday(activity('cancelled',now-3600000,now+3600000,
    {status:'CANCELLED'}),now),false);
  assert.equal(isMyEventToday(activity('completed',now-3600000,now+3600000,
    {status:'COMPLETED'}),now),false);
  assert.equal(isMyEventToday(activity('bad-start',now-3600000,now+3600000,
    {start_at:'broken'}),now),false);
  assert.equal(isMyEventToday(activity('bad-end',now-3600000,now+3600000,
    {end_at:'broken'}),now),false);
  assert.equal(isMyEventToday(activity('reversed',now+7200000,now+3600000),now),false);
  assert.equal(isMyEventToday(ongoing,NaN),false);
  assert.equal(isMyEventToday(activity('ended-at-now',now-3600000,now),now),false);
});

test('Today is a subset of verified upcoming /me/activities rows and preserves order', () => {
  const todayNow=member(activity('live',localMidnight-3600000,now+7200000));
  const todayLater=member(activity('later',now+3600000,now+7200000));
  const tomorrow=member(activity('tomorrow',nextMidnight+3600000,nextMidnight+7200000));
  const departed=member(activity('left',now+3600000,now+7200000),
    {left_at:new Date(now-3600000).toISOString()});
  const cancelled=member(activity('cancel',now+3600000,now+7200000,
    {status:'CANCELLED'}));
  const duplicated=member(todayLater.activity);
  const groups=groupMyEvents([tomorrow,cancelled,departed,todayLater,duplicated,todayNow],now);
  assert.deepEqual(groups.upcoming.map(row=>row.activity_id),['live','later','tomorrow']);
  assert.deepEqual(groups.today.map(row=>row.activity_id),['live','later']);
  assert.deepEqual(groups.past.map(row=>row.activity_id),['cancel']);
  assert.ok(groups.today.every(row=>groups.upcoming.includes(row)));
});

test('Today is empty when the only authenticated events start tomorrow', () => {
  const rows=groupMyEvents([member(activity('next-day',
    nextMidnight,nextMidnight+3600000))],now);
  assert.deepEqual(rows.today,[]);
  assert.equal(rows.upcoming.length,1);
});

test('Today tab is accessible and displays real member counts from shared grouping', () => {
  assert.ok(panel.includes("['upcoming', 'Upcoming'], ['today', 'Today'], ['past', 'Past']"));
  assert.ok(panel.includes("useState<MyEventsFilter>('upcoming')"));
  assert.ok(panel.includes('const groups = groupMyEvents(participations, now)'));
  assert.ok(panel.includes('const visible = searchMyEvents(groups[filter], query)'),
    'v43 only filters the existing authenticated Today/Upcoming/Past rows');
  assert.ok(panel.includes('accessibilityRole="tab"'));
  assert.ok(panel.includes('accessibilityState={{ selected: filter === key }}'));
  assert.ok(panel.includes('{title} ({groups[key].length})'));
  assert.ok(panel.includes("filter === 'today' && <View style={styles.todayAgendaInfo}>"));
});

test('Today empty state offers Upcoming, or Explore if nothing is joined', () => {
  assert.ok(panel.includes('Nothing scheduled for today'));
  assert.ok(panel.includes('No joined events are scheduled for your local calendar day.'));
  assert.ok(panel.includes("filter === 'today' && groups.upcoming.length > 0"));
  assert.ok(panel.includes('accessibilityLabel="View all upcoming events"'));
  assert.ok(panel.includes("onPress={() => setFilter('upcoming')}"));
  assert.ok(panel.includes("filter === 'today' && groups.upcoming.length === 0"));
  assert.ok(panel.includes('accessibilityLabel="Explore activities"'));
});

test('Today preserves arrival hint and direct authorized chat and details actions', () => {
  assert.ok(panel.includes("filter !== 'past'"));
  assert.ok(panel.includes("const canChat = chatEnabled && canOpenMyEventChat(p, now)"));
  assert.ok(panel.includes('const checkedIn = p.attendance_status ==='));
  assert.ok(panel.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(panel.includes('onPress={() => onOpenChat(p)}'));
  assert.ok(app.includes('participations={mine} unreadCounts={unreadCounts} now={discoveryNow}'));
  assert.ok(app.includes("setJoinedChatOrigin('joined'); setJoinedChatActivity(p.activity);"));
  assert.ok(app.includes("openActivityDetails(p.activity, 'joined'); setScreen('explore');"));
  assert.equal(myEventStatus(activity('live',now-3600000,now+3600000),now),'Happening now');
  assert.equal(canOpenMyEventChat(member(activity('chat',now-3600000,now+3600000)),now),true);
});

test('Today performs no global discovery, no GPS access and no new server requests', () => {
  const helper=read('../myEvents.ts');
  assert.ok(helper.includes("Today Agenda v42.0"));
  assert.ok(helper.includes("setHours(0, 0, 0, 0)"));
  assert.ok(helper.includes('setDate(nextDay.getDate() + 1)'));
  assert.ok(helper.includes('const today = upcoming.filter(row => isMyEventToday(row.activity, now));'));
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!panel.includes('expo-location'));
  assert.ok(launcher.includes("$expectedTodayAgendaMarker = 'Today Agenda v42.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP TODAY AGENDA'));
});
