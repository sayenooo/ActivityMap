import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterOrganizedEvents } from '../organizerEventList.ts';

const now = Date.parse('2026-11-17T12:00:00Z');
const activity = (id, fields = {}) => ({
  id, title: 'Lacrosse practice', category: 'Sports',
  location_name: 'Sejong University', status: 'ACTIVE',
  start_at: '2026-11-18T09:00:00Z', end_at: '2026-11-18T10:00:00Z',
  ...fields,
});
const ids = (items) => items.map(a=>a.id);

test('default All keeps active/current events first then recent history; input is untouched', () => {
  const input = [
    activity('cancelled', { status:'CANCELLED', end_at:'2026-11-19T18:00:00Z' }),
    activity('later', { start_at:'2026-11-20T09:00:00Z', end_at:'2026-11-20T10:00:00Z' }),
    activity('ended', { end_at:'2026-11-17T11:00:00Z' }),
    activity('soon'),
  ];
  const output = filterOrganizedEvents(input, '', 'all', now);
  assert.deepEqual(ids(output), ['soon','later','cancelled','ended']);
  assert.deepEqual(ids(input), ['cancelled','later','ended','soon']);
  assert.notEqual(output, input);
});

test('Active includes ongoing events but excludes cancelled, completed, expired and bad time', () => {
  const input = [
    activity('ongoing', { start_at:'2026-11-17T10:00:00Z', end_at:'2026-11-17T13:00:00Z' }),
    activity('future'),
    activity('cancel', { status:'CANCELLED' }),
    activity('complete', { status:'COMPLETED' }),
    activity('finished', { end_at:'2026-11-17T12:00:00Z' }),
    activity('broken', { end_at:'bad' }),
  ];
  assert.deepEqual(ids(filterOrganizedEvents(input, '', 'active', now)), ['ongoing','future']);
  assert.deepEqual(ids(filterOrganizedEvents(input, '', 'history', now)),
    ['cancel','complete','finished','broken']);
});

test('case-insensitive accent-folding multiword search covers title, category and venue', () => {
  const input = [
    activity('cafe', { title:'Café reading club',category:'Arts',location_name:'Sejong-University' }),
    activity('sports', { title:'Lacrosse',category:'Sports',location_name:'Campus' }),
    activity('other', { title:'Campus study',category:'Study',location_name:'Library' }),
  ];
  assert.deepEqual(ids(filterOrganizedEvents(input,'CAFE SEJONG','all',now)),['cafe']);
  assert.deepEqual(ids(filterOrganizedEvents(input,'sports lacrosse','all',now)),['sports']);
  assert.deepEqual(ids(filterOrganizedEvents(input,'reading missing','all',now)),[]);
  assert.deepEqual(filterOrganizedEvents(input,'x'.repeat(121),'all',now),[]);
});

test('events with invalid equal dates sort by id for stable display', () => {
  const input = [
    activity('b',{status:'COMPLETED',end_at:'invalid'}),
    activity('a',{status:'COMPLETED',end_at:'invalid'}),
  ];
  assert.deepEqual(ids(filterOrganizedEvents(input,'','history',now)),['a','b']);
  assert.deepEqual(filterOrganizedEvents(input,'','all',Number.NaN),[]);
});

test('Organizer 30 controls keep Manage above event list and preserve edit actions', () => {
  const panel = readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
  const launcher = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1',import.meta.url),'utf8');
  assert.ok(panel.includes('Organizer List v30.0'));
  assert.ok(panel.includes("const [organizedFilter, setOrganizedFilter] = useState<OrganizedEventFilter>('all')"));
  assert.ok(panel.includes("const [organizedLimit, setOrganizedLimit] = useState(20)"));
  assert.ok(panel.includes('filterOrganizedEvents(organized, organizedQuery, organizedFilter, clock)'));
  assert.ok(panel.includes('matchingOrganized.slice(0, organizedLimit)'));
  assert.ok(panel.includes('accessibilityLabel="Search my organized events"'));
  assert.ok(panel.includes('maxLength={120}'));
  assert.ok(panel.includes("['active', 'Active']"));
  assert.ok(panel.includes("['history', 'Past / cancelled']"));
  assert.ok(panel.includes("['all', 'All']"));
  assert.ok(panel.includes('displayedOrganized.map(activity =>'));
  assert.ok(panel.includes('accessibilityLabel="Show more organized events"'));
  assert.ok(panel.includes('setOrganizedLimit(current => current + 20)'));
  assert.ok(panel.includes('No matching events. Try another search or filter.'));
  assert.ok(panel.includes('accessibilityLabel="Reset organized event filters"'));
  assert.ok(panel.includes('onManagementOpen?.(); void showDetails(activity);'));
  assert.ok(panel.includes('onPress={() => startEditingActivity(activity)}'));
  assert.ok(panel.indexOf('{selected && <View style={styles.editor}>')
    < panel.indexOf('<Text style={styles.heading}>My organized events</Text>'));
  assert.ok(launcher.includes("$expectedOrganizerListMarker = 'Organizer List v30.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER LIST'));
});

test('search and status filters are client-side with no new authorization pathway', () => {
  const helper = readFileSync(new URL('../organizerEventList.ts',import.meta.url),'utf8');
  const panel = readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(panel.includes("request<ManagedActivity[]>('/me/organized', token)"));
  assert.ok(panel.includes("const selected = organized.find(activity => activity.id === selectedId) ?? null"));
});
