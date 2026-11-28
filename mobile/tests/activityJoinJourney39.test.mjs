import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { activityJoinJourney } from '../activityJoinJourney39.ts';

const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const panel = read('../ActivityDetailsPanel.tsx');
const app = read('../App.tsx');
const launcher = read('../../scripts/start_mobile_demo_windows.ps1');
const activity = (changes = {}) => ({
  id:'11111111-1111-4111-8111-111111111111',
  title:'Campus walk',description:'Evening meetup',category:'Outdoors',
  organizer_id:'33333333-3333-4333-8333-333333333333',
  start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T11:00:00Z',
  status:'ACTIVE',registration_open:true,attendance_enabled:false,
  location_name:'Campus',latitude:37.55,longitude:127.07,capacity:10,
  ...changes,
});
const participation = (changes = {}) => ({
  activity_id:'11111111-1111-4111-8111-111111111111',
  left_at:null,attendance_status:'JOINED',checked_in_at:null,check_in_method:null,...changes,
});
const now = Date.parse('2026-11-19T10:00:00Z');

test('Joining Journey v39.0 shows honest guest and loading states without claiming membership', () => {
  const guest = activityJoinJourney(activity(),null,false,false,false,now);
  assert.equal(guest.status,'guest');
  assert.match(guest.title,/Sign in/);
  assert.equal(activityJoinJourney(activity(),null,false,true,false,now).status,'loading');
  assert.match(activityJoinJourney(activity(),null,false,true,false,now).explanation,/server/);
});

test('joined and organizer status require verified account participation and precede closed sign-ups', () => {
  const closed = activity({registration_open:false,status:'COMPLETED'});
  const attending = activityJoinJourney(closed,participation(),true,true,false,now);
  assert.equal(attending.status,'joined');
  assert.match(attending.explanation,/confirmed by the server/);
  assert.equal(activityJoinJourney(activity(),null,true,true,true,now).status,'organizer');
  assert.equal(activityJoinJourney(activity(),participation(),false,true,false,now).status,'loading');
  assert.equal(activityJoinJourney(activity(),
    participation({left_at:'2026-11-19T10:00:00Z'}),true,true,false,now).status,'available');
});

test('joinability follows real server registration flag, cancellation and expiry', () => {
  assert.equal(activityJoinJourney(activity(),null,true,true,false,now).status,'available');
  assert.equal(activityJoinJourney(activity({registration_open:false}),null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(activity({status:'CANCELLED'}),null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(activity({status:'COMPLETED'}),null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(activity({end_at:'bad'}),null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(activity({end_at:'2026-11-19T10:00:00Z'}),null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(activity(),null,true,true,false,NaN).status,'unavailable');
});

test('Activity Details shows a truthful path from Explore to Join to chat', () => {
  assert.ok(panel.includes('Joining Journey v39.0'));
  assert.ok(panel.includes('activityJoinJourney(activity, membership, membershipReady,'));
  assert.ok(panel.includes("journey.status === 'available'"));
  assert.ok(panel.includes('Review the activity details and meeting place'));
  assert.ok(panel.includes('the server confirms registration'));
  assert.ok(panel.includes('group chat after membership is verified'));
  assert.ok(panel.includes('Open registration does not guarantee available capacity.'));
  assert.ok(panel.includes('journey.status === \'joined\''));
  assert.ok(panel.includes('Group chat access is being checked.'));
  assert.ok(panel.includes('chatAvailable ?'));
  assert.ok(panel.includes('chatAvailable = canShowChat(joined, organizer, chat?.status===\'ACTIVE\') && chatWindowOpen300'));
  assert.ok(panel.includes('!userId || !membershipReady'));
  assert.ok(panel.includes('Sign in to join this activity.'));
});

test('safe departure requires a deliberate dialog; Chat is the first post-join action', () => {
  const leaveStart = panel.indexOf('  function joinOrConfirmLeave()');
  const leaveEnd = panel.indexOf('  async function shareInvitation()',leaveStart);
  const fn = panel.slice(leaveStart,leaveEnd);
  const actions = panel.slice(panel.indexOf('    <View style={styles.actions}>'),
    panel.indexOf('  </View>;\n}', panel.indexOf('    <View style={styles.actions}>')));
  assert.ok(fn.includes('if (busy || !token || !userId || !membershipReady || organizer) return;'));
  assert.ok(fn.includes('!canJoinActivity(activity, Date.now())'));
  assert.ok(fn.includes('onJoinLeave();'));
  assert.ok(fn.includes('!canLeaveActivity(activity, Date.now())'));
  assert.ok(fn.includes("Alert.alert('Leave this activity?'"));
  assert.ok(fn.includes("text: 'Stay joined', style: 'cancel'"));
  assert.ok(fn.includes("text: 'Leave activity', style: 'destructive'"));
  assert.ok(fn.includes('onPress: () => onLeaveConfirmed(activity.id)'));
  assert.ok(actions.indexOf('accessibilityLabel="Open activity chat"') <
    actions.indexOf("accessibilityLabel={joined ? 'Leave activity' : 'Join activity'}"));
  assert.ok(actions.includes('onPress={joinOrConfirmLeave}'));
  assert.ok(actions.includes('disabled={busy || (joined ? !canLeave : !canJoin)}'));
  assert.ok(actions.includes('joined && styles.leaveSecondaryButton'));
});

test('an outdated confirmation cannot silently leave a different activity', () => {
  assert.ok(panel.includes('onLeaveConfirmed: (activityId: string) => void'));
  assert.ok(app.includes("onLeaveConfirmed={eventId => joinLeaveSelectedActivity('leave',eventId,participationRevision310,renderedGeneration)}"));
  assert.ok(app.includes('current.selected?.id!==eventId||!current.membershipReady)return;'));
  assert.ok(app.includes('!sessionEpoch.current.isCurrent(generation) ||'));
  assert.ok(app.includes('!currentGroupSend202(revision,participationOwner310.current) ||'));
  assert.ok(app.includes('const method=participationMethod310(intent,current.selected,current.membership,current.userId,Date.now());'));
  assert.ok(app.includes("onJoinLeave={()=>joinLeaveSelectedActivity('join',selected.id,participationRevision310,renderedGeneration)}"));
  assert.ok(app.includes("await api(`/activities/${eventId}/join`, requestToken, method)"));
  assert.ok(app.includes('actionInFlight.current) return;'));
  assert.ok(app.includes('setMembership(updated)'));
});

test('existing share, maps, favorites, check-in and original chat permissions remain intact', () => {
  for(const text of [
    'Share activity invitation','Add activity to Google Calendar',
    'Get directions to activity', 'Remove activity from favorites',
    'Save activity to favorites', 'Arrival confirmed',
    'Open group chat', 'unreadCount > 0', 'onOpenChat', 'onJoinLeave',
  ]) assert.ok(panel.includes(text),text);
  assert.ok(panel.includes('canShowChat(joined, organizer, chat?.status===\'ACTIVE\') && chatWindowOpen300'));
  assert.ok(!panel.includes('axios'));
  assert.ok(!panel.includes('createChat('));
  const helper = read('../activityJoinJourney39.ts');
  assert.ok(helper.includes("title: 'You organize this event'"),
    'organizer messaging now comes from the shared journey helper');
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('expo-location'));
  assert.ok(!helper.includes('SecureStore'));
});

test('launcher verifies v39 before showing the Expo QR and dependencies remain unchanged', () => {
  assert.ok(launcher.includes("$expectedJoiningJourneyMarker = 'Joining Journey v39.0'"));
  assert.ok(launcher.includes('STALE ACTIVITYMAP JOINING JOURNEY'));
  assert.ok(launcher.includes('npx expo install --check'));
  assert.ok(launcher.includes('npm test'));
  assert.ok(launcher.includes('npm run typecheck'));
});
