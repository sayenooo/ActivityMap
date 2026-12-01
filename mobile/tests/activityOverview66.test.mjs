import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activityOverview66} from '../activityOverview66.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../activityOverview66.ts');
const details=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const event=(changes={})=>({
  id:'event-66',organizer_id:'organizer-a',
  title:'Lacrosse practice',description:'Outdoor practice',
  category:'Sports',location_name:'Campus field',
  latitude:37.55,longitude:127.07,capacity:12,
  status:'ACTIVE',registration_open:true,attendance_enabled:true,
  start_at:'2026-11-18T10:00:00Z',
  end_at:'2026-11-18T12:30:00Z',
  ...changes,
});
const start=Date.parse('2026-11-18T10:00:00Z');
const end=Date.parse('2026-11-18T12:30:00Z');
const summary=(changes={},role='available',now=start-60_000)=>
  activityOverview66(event(changes),role,now);

test('v66 renders real start day and local time range without hard-coded KST',()=>{
  const result=summary();
  const date=new Intl.DateTimeFormat('en-GB',{
    weekday:'short',day:'numeric',month:'short',year:'numeric'
  }).format(new Date(start));
  assert.equal(result.dateLabel,date);
  assert.match(result.timeLabel,/\d\d:\d\d–\d\d:\d\d/);
  assert.equal(result.durationLabel,'2h 30m');
});
test('v66 rounds a 30-minute booking accurately',()=>{
  assert.equal(summary({end_at:'2026-11-18T10:30:00Z'}).durationLabel,'30m');
});
test('v66 60 minutes is 1h, no invalid trailing minutes',()=>{
  assert.equal(summary({end_at:'2026-11-18T11:00:00Z'}).durationLabel,'1h');
});
test('v66 multi-day activity duration never reports only one-hour time',()=>{
  assert.equal(summary({end_at:'2026-11-19T12:00:00Z'}).durationLabel,'1d 2h');
});
test('v66 time labels respect actual timestamps including overnight',()=>{
  // Cross midnight on the DEVICE's local calendar, not only in UTC.
  // In Seoul, 23:30Z to 01:30Z is 08:30–10:30 on the same local day.
  const localStart=new Date(2026,10,18,23,30);
  const localEnd=new Date(2026,10,19,1,30);
  const data=summary({start_at:localStart.toISOString(),
    end_at:localEnd.toISOString()});
  assert.equal(data.durationLabel,'2h');
  assert.ok(data.dateLabel.length>5);
  assert.ok(data.timeLabel.includes('ends '),'overnight events show end day');
});
test('v66 bad or reversed schedules never create a fake duration or date',()=>{
  for(const changes of [
    {start_at:'broken'},
    {end_at:'broken'},
    {end_at:'2026-11-18T09:00:00Z'},
    {end_at:'2026-11-18T10:00:00Z'},
  ]){
    const result=summary(changes);
    assert.equal(result.durationLabel,'Duration unavailable');
    assert.equal(result.dateLabel,'Date unavailable');
    assert.equal(result.timeLabel,'Time unavailable');
    assert.equal(result.phaseLabel,'Schedule unavailable');
  }
});
test('v66 active upcoming distinguishes registration open or closed',()=>{
  assert.equal(summary().phaseLabel,'Registration open');
  assert.equal(summary({registration_open:false}).phaseLabel,'Registration closed');
});
test('v66 ongoing event says Happening now, even with closed registration',()=>{
  assert.equal(summary({registration_open:false},'joined',start+1000).phaseLabel,
    'Happening now');
});
test('v66 completed and cancelled state outranks dates and registration',()=>{
  assert.equal(summary({status:'CANCELLED'}).phaseLabel,'Cancelled');
  assert.equal(summary({status:'COMPLETED'}).phaseLabel,'Completed');
});
test('v66 ended event never appears open',()=>{
  assert.equal(summary({},'available',end).phaseLabel,'Ended');
});
test('v66 NaN clock fails closed rather than announcing live event',()=>{
  assert.equal(summary({},'available',NaN).phaseLabel,'Schedule unavailable');
});
test('v66 capacity is a limit, NOT an attendee count',()=>{
  assert.equal(summary().capacityLabel,'Up to 12 participants');
  assert.equal(summary({capacity:null}).capacityLabel,'No capacity limit');
  for(const cap of [0,-1,1.5,NaN,Infinity]){
    assert.equal(summary({capacity:cap}).capacityLabel,'Capacity unavailable');
  }
  assert.ok(helper.includes('Capacity is NOT'));
});
test('v66 only verified journey statuses produce membership copy',()=>{
  const roles={
    guest:'Sign in to join',loading:'Checking your registration',
    organizer:'You organize this',joined:'You are attending',
    available:'Not joined',unavailable:'Registration unavailable'
  };
  for(const [role,label] of Object.entries(roles)){
    assert.equal(summary({},role).participationLabel,label);
  }
});
test('v66 hero uses existing validated activity and journey, never invented roster',()=>{
  assert.ok(details.includes('activityOverview66(activity,journey.status,clock307)'));
  assert.ok(details.includes('overview66.participationLabel'));
  assert.ok(details.includes('overview66.capacityLabel'));
  assert.ok(details.includes('overview66.durationLabel'));
  assert.ok(details.includes('overview66.dateLabel'));
  assert.ok(details.includes('overview66.timeLabel'));
  assert.ok(details.includes('Capacity is not a live attendee count'));
  assert.ok(!helper.includes('attendeeCount'));
  assert.ok(!helper.includes('participants.map('));
});
test('v66 small-screen hero has two fact cards and one account-status strip',()=>{
  assert.ok(details.includes('<View style={styles.overviewGrid66}>'));
  assert.ok(details.includes('<View style={styles.overviewDate66}>'));
  assert.ok(details.includes('<View style={styles.overviewDuration66}>'));
  assert.ok(details.includes('<View style={styles.overviewStatus66}>'));
  assert.ok(details.includes('flexDirection:\'row\',gap:8'));
});
test('v66 quick directions only appear when actual coordinates are valid',()=>{
  assert.ok(details.includes('hasCoordinates && <Pressable'));
  assert.ok(details.includes('accessibilityLabel="Quick directions to activity"'));
  assert.ok(details.includes('onPress={() => void openDirections()}'));
  assert.ok(details.includes('directionsUrlForActivity(activity)'));
  assert.ok(details.includes('Get directions to activity'));
});
test('v66 quick Google Calendar action is draft only, never auto-saves',()=>{
  assert.ok(details.includes('calendarUrl && <Pressable'));
  assert.ok(details.includes('accessibilityLabel="Quick add to Google Calendar"'));
  assert.ok(details.includes('onPress={() => void openCalendarDraft()}'));
  assert.ok(details.includes('nothing is saved automatically'));
  assert.ok(details.includes('Add activity to Google Calendar'));
});
test('v66 invitation is voluntary and existing expiry guard still runs',()=>{
  assert.ok(details.includes('accessibilityLabel="Share activity invitation"'));
  assert.ok(details.includes('onPress={() => void shareInvitation()}'));
  assert.ok(details.includes('canShareActivity(activity, Date.now())'));
  assert.ok(details.includes('buildActivityInvitation(activity, Date.now())'));
});
test('v66/v71 hero shortcuts are four distinct accessible buttons in two columns',()=>{
  const row=details.slice(details.indexOf('<View style={styles.heroShortcuts66}>'),
    details.indexOf('<Text style={styles.heroDisclaimer66}>'));
  assert.equal((row.match(/<Pressable/g)||[]).length,4);
  assert.equal((row.match(/<\/Pressable>/g)||[]).length,4);
  assert.ok(details.includes('heroShortcut66:{flexGrow:1,flexBasis:\'46%\',minWidth:120,minHeight:56'));
});
test('v66 protected Join and Leave stay in the sticky bottom panel',()=>{
  assert.ok(details.includes('onPress={joinOrConfirmLeave}'));
  assert.ok(details.includes('onLeaveConfirmed(activity.id)'));
  assert.ok(details.includes('disabled={busy || (joined ? !canLeave : !canJoin)}'));
  assert.ok(details.includes('style={styles.actions}'));
  assert.ok(details.indexOf('<View style={styles.actions}>')>
    details.indexOf('</ScrollView>'));
});
test('v66 chat is still server-verified, with unread state and scheduled closure',()=>{
  assert.ok(details.includes('canShowChat(joined, organizer, chat?.status===\'ACTIVE\') && chatWindowOpen300'));
  assert.ok(details.includes('chatAvailable &&'));
  assert.ok(details.includes('onPress={openCurrentChat307}'));
  assert.ok(details.includes('unreadCount > 0'));
  assert.ok(details.includes('!chatWindowOpen119(activity,Date.now()))return;'));
  assert.ok(app.includes('onOpenChat={openExploreChat227}'));
});
test('v66 original arrival confirmation and guest-safe views remain',()=>{
  assert.ok(details.includes("membership?.attendance_status === 'CHECKED_IN'"));
  assert.ok(details.includes('Sign in to join this activity.'));
  assert.ok(details.includes('membershipReady'));
  assert.ok(details.includes('activityJoinJourney(activity, membership, membershipReady,'));
});
test('v66 original map and join schedule requirements are unchanged',()=>{
  assert.ok(details.includes('<MapView'));
  assert.ok(details.includes('<Marker coordinate='));
  assert.ok(details.includes('TILE_URL'));
  assert.ok(details.includes('calendarDraftUrlForActivity(activity'));
  assert.ok(details.includes('canJoinActivity(activity, Date.now())'));
});
test('v66 no new native permissions, transport or data model',()=>{
  for(const forbidden of ['fetch(', 'axios', 'AsyncStorage','SecureStore',
    'expo-location','expo-calendar', 'request(', 'setInterval(']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(!helper.includes('memberNames'));
});
test('v66 detail navigation retains all four original origins',()=>{
  assert.ok(app.includes("detailsOrigin === 'calendar' ? 'Back to Calendar'"));
  assert.ok(app.includes("detailsOrigin === 'organize' ? 'Back to Organize'"));
  assert.ok(app.includes("detailsOrigin === 'joined' ? 'Back to My Events'"));
  // v88 returns to the originating private chat when verified; all normal origins remain.
  const detailsBack=app.slice(
    app.indexOf('onBack={() => {',app.indexOf('<ActivityDetailsPanel')),
    app.indexOf('onJoinLeave={()=>joinLeaveSelectedActivity(',app.indexOf('<ActivityDetailsPanel')));
  assert.ok(detailsBack.includes('canReturnToPrivateChat88(directReturn88,userId,selected.id)'));
  assert.ok(detailsBack.includes('setSelected(null);'));
  assert.ok(detailsBack.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
});

test('v66 one day plus half hour is not mislabeled as one day zero hours',()=>{
  assert.equal(summary({end_at:'2026-11-19T10:30:00Z'}).durationLabel,'1d 30m');
});
test('v66 exact one-day event shows 1d without invented hours',()=>{
  assert.equal(summary({end_at:'2026-11-19T10:00:00Z'}).durationLabel,'1d');
});
