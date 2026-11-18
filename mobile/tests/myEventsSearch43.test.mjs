import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupMyEvents, searchMyEvents } from '../myEvents.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../MyEventsPanel.tsx');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const now = Date.parse('2026-11-18T10:00:00Z');
const event = (id,title,category,place,changes={}) => ({
  id,title,category,location_name:place,attendance_enabled:false,
  start_at:'2026-11-19T10:00:00Z',end_at:'2026-11-19T12:00:00Z',
  status:'ACTIVE',...changes,
});
const joined = (activity,changes={}) => ({
  activity_id:activity.id,activity,left_at:null,attendance_status:'JOINED',
  checked_in_at:null,check_in_method:null,...changes,
});

test('My Events Search v43.0 accepts accent, punctuation, casing and spaced words', () => {
  const rows=[joined(event('a','Café & Code','Technology','Sejong University')),
    joined(event('b','Lacrosse Training','Sports','Outdoor Stadium'))];
  assert.deepEqual(searchMyEvents(rows,'CAFE code'),[rows[0]]);
  assert.deepEqual(searchMyEvents(rows,'sejong café'),[rows[0]]);
  assert.deepEqual(searchMyEvents(rows,'Technology   SEJONG'),[rows[0]]);
  assert.deepEqual(searchMyEvents(rows,'Outdoor, lacrosse'),[rows[1]]);
  assert.deepEqual(searchMyEvents(rows,'U N I V E R S I T Y'),[]);
});

test('search is local, non-mutating, deterministic, and blank means show all', () => {
  const rows=[joined(event('a','Art','Culture','Gallery')),
    joined(event('b','Hiking','Outdoors','Bukhansan'))];
  const before=rows.slice();
  assert.deepEqual(searchMyEvents(rows,''),rows);
  assert.deepEqual(searchMyEvents(rows,'  '),rows);
  assert.deepEqual(searchMyEvents(rows,'--'),rows);
  assert.notStrictEqual(searchMyEvents(rows,''),rows);
  assert.deepEqual(searchMyEvents(rows,'hiking'),[rows[1]]);
  assert.deepEqual(rows,before);
});

test('query never matches IDs, attendance fields, or private membership data', () => {
  const a=joined(event('secret-uuid','Morning Walk','Outdoors','Campus'));
  a.checked_in_at='2026-11-18T10:00:00Z';
  assert.deepEqual(searchMyEvents([a],'secret-uuid'),[]);
  assert.deepEqual(searchMyEvents([a],'checked_in'),[]);
  assert.deepEqual(searchMyEvents([a],'Campus'),[a]);
  assert.deepEqual(searchMyEvents([a],'morning unrelated'),[]);
});

test('only already-authorized Upcoming, Today and Past memberships can be searched', () => {
  const present=joined(event('today','Today Yoga','Wellness','Campus',{
    start_at:'2026-11-18T09:00:00Z',end_at:'2026-11-18T11:00:00Z',
  }));
  const future=joined(event('future','Tomorrow Yoga','Wellness','Campus'));
  const history=joined(event('past','Old Yoga','Wellness','Campus',{
    end_at:'2026-11-17T12:00:00Z',start_at:'2026-11-17T09:00:00Z',
  }));
  const left=joined(event('left','Private Yoga','Wellness','Campus'),{left_at:'2026-11-17T11:00:00Z'});
  const groups=groupMyEvents([present,future,history,left],now);
  assert.deepEqual(searchMyEvents(groups.upcoming,'yoga').map(row=>row.activity_id),['today','future']);
  assert.deepEqual(searchMyEvents(groups.today,'yoga').map(row=>row.activity_id),['today']);
  assert.deepEqual(searchMyEvents(groups.past,'yoga').map(row=>row.activity_id),['past']);
  assert.deepEqual(searchMyEvents(groups.upcoming,'private'),[]);
});

test('search fails safely for missing public text fields and long input', () => {
  const row=joined(event('one','Drawing','Art','Room 204'));
  const corrupt=joined(event('bad',null,null,undefined));
  assert.deepEqual(searchMyEvents([corrupt,row],'drawing'),[row]);
  assert.deepEqual(searchMyEvents([corrupt,row],'room'),[row]);
  assert.deepEqual(searchMyEvents([row],'drawing'.repeat(300)),[]);
});

test('My Events keeps existing selected tab while applying text search', () => {
  assert.ok(panel.includes("useState<MyEventsFilter>('upcoming')"));
  assert.ok(panel.includes("const [query, setQuery] = useState('')"));
  assert.ok(panel.includes('const visible = searchMyEvents(groups[filter], query)'));
  assert.ok(panel.includes('{title} ({groups[key].length})'),
    'tab totals remain based on real memberships, not query-result guesses');
  assert.ok(panel.includes('{visible.length} of {groups[filter].length} matching {filter} events'));
  assert.ok(panel.includes('onPress={() => setFilter(key)}'));
});

test('accessible search input is clearable, bounded, and does not request network data', () => {
  assert.ok(panel.includes('accessibilityLabel="Search my events"'));
  assert.ok(panel.includes('placeholder="Search your events or places"'));
  assert.ok(panel.includes('onChangeText={setQuery}'));
  assert.ok(panel.includes('maxLength={100}'));
  assert.ok(panel.includes('autoCorrect={false}'));
  assert.ok(panel.includes('accessibilityLabel="Clear my events search"'));
  assert.ok(panel.includes("onPress={() => setQuery('')}"));
  assert.ok(!panel.includes('fetch('));
});

test('a no-results search explains the outcome and can be cleared', () => {
  assert.ok(panel.includes('No matching events'));
  assert.ok(panel.includes('Try a different title, category or place, or clear your search.'));
  assert.ok(panel.includes('accessibilityLabel="Clear search filters"'));
  assert.ok(panel.includes('>Clear search</Text>'));
  assert.ok(panel.includes("!hasSearch && filter === 'today' && groups.upcoming.length > 0"));
  assert.ok(panel.includes("!hasSearch && (filter === 'upcoming' || (filter === 'today' && groups.upcoming.length === 0))"));
  assert.ok(panel.includes('Nothing scheduled for today'));
});

test('search does not change chat authorization, check-in or navigation handlers', () => {
  assert.ok(panel.includes('const canChat = chatEnabled && canOpenMyEventChat(p, now)'));
  assert.ok(panel.includes("const checkedIn = p.attendance_status === 'CHECKED_IN'"));
  assert.ok(panel.includes('onPress={() => onOpenChat(p)}'));
  assert.ok(panel.includes('onPress={() => onOpenDetails(p)}'));
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel key={userId}"));
  assert.ok(app.includes('participations={mine} unreadCounts={unreadCounts} now={discoveryNow}'));
  assert.ok(app.includes("setJoinedChatOrigin('joined'); setJoinedChatActivity(p.activity);"));
});

test('launcher rejects stale My Events Search v43 without extra endpoints/permissions', () => {
  const source=read('../myEvents.ts');
  assert.ok(source.includes('My Events Search v43.0'));
  assert.ok(source.includes('normalizeMyEventSearch'));
  assert.ok(!source.includes('fetch('));
  assert.ok(!source.includes('expo-location'));
  assert.ok(!panel.includes('expo-location'));
  assert.ok(launcher.includes("$expectedMyEventsSearchMarker = 'My Events Search v43.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP MY EVENTS SEARCH'));
});
