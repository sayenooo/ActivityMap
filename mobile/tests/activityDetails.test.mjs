import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityAvailability, canJoinActivity, canLeaveActivity, canShowChat, isJoinedToActivity } from '../activityDetails.ts';

const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const details = readFileSync(new URL('../ActivityDetailsPanel.tsx', import.meta.url), 'utf8');
const now = Date.parse('2026-11-17T12:00:00Z');
const event = (overrides = {}) => ({
  id: 'event-1', organizer_id: 'organizer-1', title: 'Lacrosse practice',
  description: 'Meet at the outdoor field', category: 'Sports', location_name: 'Campus field',
  latitude: 37.55, longitude: 127.07, start_at: '2026-11-17T13:00:00Z',
  end_at: '2026-11-17T15:00:00Z', capacity: 12, status: 'ACTIVE',
  registration_open: true, attendance_enabled: false, ...overrides,
});

test('registration is allowed only for an active open event before its start', () => {
  assert.equal(canJoinActivity(event(), now), true);
  assert.equal(canJoinActivity(event({ status: 'CANCELLED' }), now), false);
  assert.equal(canJoinActivity(event({ status: 'COMPLETED' }), now), false);
  assert.equal(canJoinActivity(event({ registration_open: false }), now), false);
  assert.equal(canJoinActivity(event({ end_at: 'broken' }), now), false);
  assert.equal(canJoinActivity(event({ end_at: '2026-11-17T12:00:00Z' }), now), false);
});

test('participation excludes former attendees but keeps checked-in members', () => {
  assert.equal(isJoinedToActivity(null), false);
  assert.equal(isJoinedToActivity({ activity_id: 'one', left_at: '2026-11-17T11:00:00Z',
    attendance_status: 'JOINED', checked_in_at: null, check_in_method: null }), false);
  assert.equal(isJoinedToActivity({ activity_id: 'one', left_at: null,
    attendance_status: 'CHECKED_IN', checked_in_at: '2026-11-17T11:00:00Z',
    check_in_method: 'MANUAL' }), true);
});

test('availability never claims a cancelled, completed, closed or ended event is open', () => {
  assert.equal(activityAvailability(event(), now), 'Registration open');
  assert.equal(activityAvailability(event({ registration_open: false }), now), 'Registration closed');
  assert.equal(activityAvailability(event({ status: 'CANCELLED' }), now), 'Cancelled');
  assert.equal(activityAvailability(event({ status: 'COMPLETED' }), now), 'Completed');
  assert.equal(activityAvailability(event({ end_at: '2026-11-17T12:00:00Z' }), now), 'Ended');
});

test('chat shortcut requires access eligibility and an actual authorized chat', () => {
  assert.equal(canShowChat(false, false, true), false);
  assert.equal(canShowChat(true, false, false), false);
  assert.equal(canShowChat(true, false, true), true);
  assert.equal(canShowChat(false, true, true), true);
});

test('activity details opens directly from Explore markers, list cards and My Events', () => {
  assert.ok(app.includes("import ActivityDetailsPanel from './ActivityDetailsPanel'"));
  assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'),
    'map pins focus a preview instead of navigating away immediately');
  assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"),
    'the selected pin preview still opens the original activity details');
  assert.ok(app.includes("openActivityDetails(activity, 'explore')"));
  // My Events now delegates to a dedicated panel, but preserves its origin.
  assert.ok(app.includes("screen === 'joined' && <MyEventsPanel"));
  assert.ok(app.includes("openActivityDetails(p.activity, 'joined'); setScreen('explore');"));
  assert.ok(app.includes("openActivityDetails(activity, 'organize')"));
  assert.ok(app.includes("setScreen('explore')"));
  assert.ok(app.includes("selected && (!token || screen === 'explore')"));
  assert.ok(!app.includes("{selected && (!token || screen === 'explore') && <View style={styles.section}>"));
});

test('Back respects origin, and switching events resets old chat and participation', () => {
  assert.ok(app.includes('onBack={() => {'));
  assert.ok(app.includes('canReturnToPrivateChat88(directReturn88,userId,selected.id)'));
  assert.ok(app.includes("if(returning88){setDirectPeer(returning88.peer);setScreen('chats');}"));
  assert.ok(app.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
  assert.ok(app.includes('setDirectReturn88(null);'));
  assert.ok(app.includes("detailsOrigin === 'joined' ? 'Back to My Events'"));
  assert.ok(app.includes("detailsOrigin === 'organize' ? 'Back to Organize'"));
  const opening = app.slice(app.indexOf('function openActivityDetails('), app.indexOf('function joinLeaveSelectedActivity('));
  assert.ok(opening.includes('setMembership(null)'));
  assert.ok(opening.includes('setMembershipReady(false)'));
  assert.ok(opening.includes('setChat(null)'));
  // ActivityMap 9.0 preserves the old activity's draft rather than deleting it.
  // The composer is scoped to the authenticated account AND selected activity.
  assert.ok(app.includes("useChatDraft(userId ?? '', 'group', selected?.id ?? '')"));
  assert.ok(opening.includes('setMessages([]); setChatOpen(false)'));
  assert.ok(!opening.includes("setDraft('')"),
    'changing activity must not delete the previous chat\'s saved draft');
  assert.ok(opening.includes('setSelected(activity)'));
});

test('Join/Leave use the existing authenticated endpoint, and unread chat remains a direct action', () => {
  assert.ok(app.includes("await api(`/activities/${eventId}/join`, requestToken, method)"));
  assert.ok(app.includes("current.selected?.id!==eventId||!current.membershipReady)return;"));
  assert.ok(app.includes("onJoinLeave={()=>joinLeaveSelectedActivity('join',selected.id,participationRevision310,renderedGeneration)}"));
  assert.ok(app.includes("onOpenChat={openExploreChat227}"));
  assert.ok(details.includes("onJoinLeave: () => void"));
  assert.ok(details.includes("onOpenChat: () => void"));
  assert.ok(details.includes("!userId || !membershipReady"));
  assert.ok(details.includes("chatAvailable = canShowChat(joined, organizer, chat?.status==='ACTIVE') && chatWindowOpen300"));
  assert.ok(details.includes("Open group chat"));
  assert.ok(details.includes("unreadCount > 0"));
});

test('details include start/end, location pin, arrival status and a guest-safe view', () => {
  assert.ok(details.includes('displayEventTime(activity.start_at)'));
  assert.ok(details.includes('displayEventTime(activity.end_at)'));
  assert.ok(details.includes("activity.location_name"));
  assert.ok(details.includes('<Marker coordinate='));
  assert.ok(details.includes("membership?.attendance_status === 'CHECKED_IN'"));
  assert.ok(details.includes("Sign in to join this activity."));
  assert.ok(details.includes('disabled={busy || (joined ? !canLeave : !canJoin)}'));
});

test('v96 malformed open flags and invalid clocks never enable Join', () => {
  for (const registration_open of ['true', 1, null, undefined, 'false']) {
    assert.equal(canJoinActivity(event({ registration_open }), now), false);
    assert.equal(activityAvailability(event({ registration_open }), now), 'Registration unavailable');
  }
  for (const clock of [NaN, Infinity, -Infinity]) {
    assert.equal(canJoinActivity(event(), clock), false);
    assert.equal(activityAvailability(event(), clock), 'Schedule unavailable');
  }
});

test('v96 active exact boolean flag remains compatible with open and closed UI', () => {
  assert.equal(canJoinActivity(event({ registration_open: true }), now), true);
  assert.equal(activityAvailability(event({ registration_open: true }), now), 'Registration open');
  assert.equal(canJoinActivity(event({ registration_open: false }), now), false);
  assert.equal(activityAvailability(event({ registration_open: false }), now), 'Registration closed');
  assert.equal(activityAvailability(event({ status: 'UNKNOWN' }), now), 'Registration unavailable');
});

test('v301 Join and voluntary Leave close at start, including exact boundary',()=>{
 const start=Date.parse(event().start_at);
 for(const action of [canJoinActivity,canLeaveActivity]){
  assert.equal(action(event(),start-1),true);
  assert.equal(action(event(),start),false);
  assert.equal(action(event(),start+1),false);
  assert.equal(action(event({start_at:'bad'}),now),false);
  assert.equal(action(event({status:'CANCELLED'}),now),false);
 }
 assert.equal(canLeaveActivity(event({registration_open:false}),now),true);
 assert.equal(canJoinActivity(event({registration_open:false}),now),false);
 assert.equal(activityAvailability(event(),start),'Registration closed');
});
