import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canOpenOrganizerChat, summarizeOrganizerHub } from '../organizerHub36.ts';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const panel = read('../OrganizerPanel.tsx');
const app = read('../App.tsx');
const inbox = read('../chatInbox.ts');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const now = Date.parse('2026-11-17T12:00:00Z');
const event = (changes = {}) => ({
  id: '11111111-1111-4111-8111-111111111111',
  status: 'ACTIVE',
  start_at: '2026-11-18T10:00:00Z',
  end_at: '2026-11-18T11:00:00Z',
  ...changes,
});

test('Organizer Hub is based only on authorized organizer rows, with ongoing before upcoming', () => {
  const running = event({ id: 'a', start_at: '2026-11-17T11:00:00Z',
    end_at: '2026-11-17T15:00:00Z' });
  const next = event({ id: 'b', start_at: '2026-11-17T13:00:00Z',
    end_at: '2026-11-17T14:00:00Z' });
  const old = event({ id: 'c', start_at: '2026-11-16T09:00:00Z',
    end_at: '2026-11-16T10:00:00Z' });
  const cancelled = event({ id: 'd', status: 'CANCELLED' });
  const completed = event({ id: 'e', status: 'COMPLETED' });
  const input = [next, old, cancelled, completed, running];
  assert.deepEqual(summarizeOrganizerHub(input, now), {
    ongoing: 1, upcoming: 1, history: 3, nextEvent: running,
  });
  assert.deepEqual(input, [next, old, cancelled, completed, running],
    'summaries must not reorder or mutate the authenticated server response');
});

test('ongoing events have stable deterministic order and nearest future wins otherwise', () => {
  const run2 = event({id:'b', start_at:'2026-11-17T11:00:00Z', end_at:'2026-11-17T15:00:00Z'});
  const run1 = {...run2,id:'a'};
  assert.equal(summarizeOrganizerHub([run2,run1],now).nextEvent.id,'a');
  const later = event({id:'b', start_at:'2026-11-20T10:00:00Z',
    end_at:'2026-11-20T11:00:00Z'});
  const soon = event({id:'a', start_at:'2026-11-18T10:00:00Z',
    end_at:'2026-11-18T11:00:00Z'});
  assert.equal(summarizeOrganizerHub([later,soon],now).nextEvent.id,'a');
  assert.deepEqual(summarizeOrganizerHub([],now),
    {ongoing:0,upcoming:0,history:0,nextEvent:null});
});

test('invalid schedules and NaN time never fabricate events', () => {
  const entries = [event({start_at:'not a date'}),
    event({end_at:'bad'}),
    event({start_at:'2026-11-19T14:00:00Z',end_at:'2026-11-19T14:00:00Z'}),
    event({start_at:'2026-11-19T15:00:00Z',end_at:'2026-11-19T14:00:00Z'})];
  assert.deepEqual(summarizeOrganizerHub(entries,now),
    {ongoing:0,upcoming:0,history:0,nextEvent:null});
  assert.deepEqual(summarizeOrganizerHub([event()],Number.NaN),
    {ongoing:0,upcoming:0,history:0,nextEvent:null});
});

test('organizer chat shortcut respects the server chat closing window', () => {
  const ended = event({start_at:'2026-11-16T10:00:00Z',end_at:'2026-11-16T11:00:00Z'});
  const end = Date.parse(ended.end_at);
  assert.equal(canOpenOrganizerChat(ended,end - 1),true);
  assert.equal(canOpenOrganizerChat(ended,end),false);
  assert.equal(canOpenOrganizerChat(event(),now),true);
  assert.equal(canOpenOrganizerChat(event({end_at:'bad'}),now),false);
  assert.equal(canOpenOrganizerChat(event({start_at:'bad'}),now),false);
  assert.equal(canOpenOrganizerChat(event(),Number.NaN),false);
  assert.equal(canOpenOrganizerChat(event({status:'CANCELLED'}),now),false,
    'cancelled chats cannot claim time remaining without cancelled_at');
  const cancellationTime=Date.parse('2026-11-17T11:00:00Z');
  const cancelled=event({status:'CANCELLED',cancelled_at:new Date(cancellationTime).toISOString(),
    end_at:'2026-11-24T11:00:00Z'});
  assert.equal(canOpenOrganizerChat(cancelled,cancellationTime),false);
  assert.equal(canOpenOrganizerChat(cancelled,cancellationTime+1),false);
});

test('organizer hub is shown only after /me/organized resolves; no fake pending counts', () => {
  assert.ok(panel.includes('Organizer Hub v36.0'));
  assert.ok(panel.includes('const [organizedLoaded, setOrganizedLoaded] = useState(false)'));
  assert.ok(panel.includes('setOrganizedLoaded(false); setOrganizedLoadFailed(false); setScheduleAcknowledged(false)'));
  assert.ok(panel.includes('!active||!organizedReads315.current.isCurrent(ticket)'));
  assert.ok(panel.includes("if(!Array.isArray(rows))throw new Error('Invalid organized activities response')"));
  assert.ok(panel.includes('setOrganizedLoadFailed(true)'),
    'a network error cannot be mistaken for zero organized events');
  assert.ok(panel.includes('Organized events unavailable. Tap Refresh to retry.'));
  assert.ok(panel.includes('setOrganizedLoaded(true)'));
  assert.ok(panel.includes('summarizeOrganizerHub(organized, clock)'));
  assert.ok(panel.includes('const primaryOrganized = hubSummary.nextEvent'));
  assert.ok(panel.includes('{organizedLoaded && organized.length > 0 && <View style={styles.hubContainer}>'));
  assert.ok(panel.includes('hubSummary.ongoing'));
  assert.ok(panel.includes('hubSummary.upcoming'));
  assert.ok(panel.includes('hubSummary.history'));
  assert.ok(panel.includes('No active events to manage.'));
  assert.ok(panel.includes('Only your organized events are counted.'));
  assert.ok(panel.includes("request<ManagedActivity[]>('/me/organized', token)"));
});

test('next event and Manage open existing event-specific actions', () => {
  const hub = panel.slice(panel.indexOf('    {organizedLoaded && organized.length > 0'),
    panel.indexOf('    <Text style={styles.heading}>My organized events</Text>'));
  assert.ok(hub.includes('accessibilityLabel={`Manage next event:'));
  assert.ok(hub.includes('onManagementOpen?.(); void showDetails(primaryOrganized);'));
  assert.ok(hub.includes('onOpenMessages && canOpenOrganizerChat(primaryOrganized, clock)'));
  assert.ok(hub.includes('onPress={() => onOpenMessages(primaryOrganized)}'));
  assert.ok(panel.includes('accessibilityLabel={`Open group chat for ${selected.title}`}'));
  assert.ok(panel.includes('onPress={() => onOpenMessages(selected)}'));
  assert.ok(app.includes('setJoinedChatOrigin(\'organize\'); setJoinedChatActivity(activity);'));
  assert.ok(app.includes('onOpenMessages={activity =>'));
});

test('every eligible card has Messages even with zero unread; unread badge stays factual', () => {
  const cards = panel.slice(panel.indexOf('    {displayedOrganized.map(activity =>'),
    panel.indexOf('    {displayedOrganized.length < matchingOrganized.length'));
  assert.ok(cards.includes('organizerUnreadLabel(unreadByActivity[activity.id])'));
  assert.ok(cards.includes('{!!unreadLabel && <Text style={styles.unreadNote}>'));
  assert.ok(cards.includes('onOpenMessages && canOpenOrganizerChat(activity, clock)'));
  assert.ok(cards.includes("💬 Messages{unreadLabel ? ` · ${unreadLabel}` : ''}"));
  assert.ok(cards.includes('onPress={() => onOpenMessages(activity)}'));
  assert.ok(!cards.includes('!!unreadLabel && onOpenMessages'));
  assert.ok(inbox.includes('chatWindowOpen119(activity, now)'));
  assert.ok(read('../organizerHub36.ts').includes('chatWindowOpen119(event, now)'));
});

test('existing private chat-access API remains authoritative; no new permission/endpoint', () => {
  const helper = read('../organizerHub36.ts');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
  assert.ok(panel.includes("request<ManagedActivity[]>('/me/organized', token)"));
  assert.ok(!panel.includes('createOrganizerChat('));
  assert.ok(launcher.includes("$expectedOrganizerHubMarker = 'Organizer Hub v36.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP ORGANIZER HUB'));
});
