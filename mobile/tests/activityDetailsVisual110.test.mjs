import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {AM108,activityCategoryVisual108} from '../activityMapTheme108.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const details=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const source=read('../activityMapTheme108.ts');

test('v110 Activity Details retains ActivityMap original design language',()=>{
 assert.ok(details.includes("import {AM108,activityCategoryVisual108} from './activityMapTheme108'"));
 assert.ok(details.includes('backgroundColor:AM108.ink'));
 assert.ok(details.includes('backgroundColor:AM108.primary'));
 assert.ok(details.includes('color:AM108.lime'));
 assert.equal(AM108.primary,'#245BFF');
});
test('v110 event cover uses actual title, location and server-provided category',()=>{
 assert.ok(details.includes('ACTIVITYMAP  /  EXPERIENCE'));
 assert.ok(details.includes('{activity.title}'));
 assert.ok(details.includes('activity.location_name'));
 assert.ok(details.includes('activityCategoryVisual108(activity.category)'));
 assert.ok(details.includes('categoryVisual110.symbol'));
 assert.ok(details.includes('categoryVisual110.tint'));
 assert.ok(details.includes('categoryVisual110.accent'));
});
test('v110 event cover does not display invented photos, stars or prices',()=>{
 assert.ok(!details.includes('https://images'));
 assert.ok(!details.includes('randomPhoto'));
 assert.ok(!details.includes('averageRating'));
 assert.ok(!details.includes('pricePerSession'));
 assert.ok(!details.includes('registrationCount'));
 assert.ok(!details.includes('remainingSpots'));
});
test('v110 opens activity detail from existing routes without changing authentication',()=>{
 assert.ok(app.includes("import ActivityDetailsPanel from './ActivityDetailsPanel'"));
 assert.ok(app.includes("openActivityDetails(activity, 'explore')"));
 assert.ok(app.includes("openActivityDetails(p.activity, 'joined')"));
 assert.ok(details.includes('membershipReady'));
 assert.ok(details.includes("chatAvailable = canShowChat(joined, organizer, chat?.status==='ACTIVE')"));
});
test('v110 hero status uses real schedule and join state, not a fabricated booking',()=>{
 assert.ok(details.includes('activityAvailability(activity,clock307)'));
 assert.ok(details.includes('canJoin&&styles.availabilityOpen110'));
 assert.ok(details.includes('activityOverview66(activity,journey.status,clock307)'));
 assert.ok(details.includes('overview66.capacityLabel'));
 assert.ok(details.includes('Capacity is not a live attendee count'));
 assert.ok(details.includes('readiness96.description'));
});
test('v110 When and Duration cards preserve time source, labels and adaptive flex',()=>{
 assert.ok(details.includes('<View style={styles.overviewGrid66}>'));
 assert.ok(details.includes('<View style={styles.overviewDate66}>'));
 assert.ok(details.includes('<View style={styles.overviewDuration66}>'));
 assert.ok(details.includes('overview66.dateLabel'));
 assert.ok(details.includes('overview66.timeLabel'));
 assert.ok(details.includes('overview66.durationLabel'));
 assert.ok(details.includes("overviewGrid66:{flexDirection:'row',gap:8"));
 assert.ok(details.includes('minWidth:0'));
});
test('v110 original Join is not duplicated or made available to unauthorized people',()=>{
 assert.ok(details.includes('onPress={joinOrConfirmLeave}'));
 assert.equal((details.match(/onPress=\{joinOrConfirmLeave\}/g)||[]).length,1);
 assert.ok(details.includes('disabled={busy || (joined ? !canLeave : !canJoin)}'));
 assert.ok(details.includes('!token || !userId || !membershipReady || organizer'));
 assert.ok(details.includes('!canJoinActivity(activity, Date.now())'));
 assert.ok(details.includes('onJoinLeave();'));
});
test('v110 Leave remains a confirmation and server-owned access is unchanged',()=>{
 assert.ok(details.includes("Alert.alert('Leave this activity?'"));
 assert.ok(details.includes("text: 'Stay joined', style: 'cancel'"));
 assert.ok(details.includes("text: 'Leave activity', style: 'destructive'"));
 assert.ok(details.includes('onPress: () => onLeaveConfirmed(activity.id)'));
 assert.ok(details.includes('joined && styles.leaveSecondaryButton'));
});
test('v110 chat is only available after authenticated authorized membership',()=>{
 assert.ok(details.includes('postJoinChat97(activity.id,membership,membershipReady,'));
 assert.ok(details.includes('postJoin97.canOpen && <Pressable'));
 assert.ok(details.includes('chatAvailable &&'));
 assert.ok(details.includes('onPress={openCurrentChat307}'));
 assert.ok(details.includes("!chatWindowOpen119(activity,Date.now())"));
 assert.ok(details.includes('unreadCount > 0'));
});
test('v110 human-readable fixed footer respects each verified role',()=>{
 assert.ok(details.includes("membershipReady&&joined?'You’re on the list':organizer?'Your activity':'Make it happen'"));
 assert.ok(details.includes('YOUR NEXT MOVE'));
 assert.ok(details.includes('styles.actionHeading110'));
 assert.ok(details.includes('readiness96.footerHint'));
 assert.ok(details.includes('accessibilityLiveRegion="polite"'));
});
test('v110 Directions and Calendar stay explicit external user actions',()=>{
 assert.ok(details.includes('directionsUrlForActivity(activity)'));
 assert.ok(details.includes('calendarDraftUrlForActivity(activity)'));
 assert.ok(details.includes('onPress={() => void openDirections()}'));
 assert.ok(details.includes('onPress={() => void openCalendarDraft()}'));
 assert.ok(details.includes('nothing is saved automatically'));
 assert.ok(details.includes('Calendar opens a draft for review'));
});
test('v110 public invitation and private friend selector stay distinct',()=>{
 assert.ok(details.includes('buildActivityInvitation(activity, Date.now())'));
 assert.ok(details.includes('canShareActivity(activity, Date.now())'));
 assert.ok(details.includes('onPress={() => void shareInvitation()}'));
 assert.ok(details.includes('onInviteFriend70(peer)'));
 assert.ok(details.includes('setInvitePicker70(false)'));
 assert.ok(details.includes('ActivityInvitePicker70'));
});
test('v110 status styles preserve warning, confirmed and ready states',()=>{
 for(const marker of [
  "readiness96.tone==='ready'&&styles.joinReadinessReady96",
  "readiness96.tone==='confirmed'&&styles.joinReadinessConfirmed96",
  "readiness96.tone==='warning'&&styles.joinReadinessWarning96",
 ])
  assert.ok(details.includes(marker),marker);
 assert.ok(details.includes('joining')||details.includes('Join'));
});
test('v110 header, actions and cards have responsive widths and comfortable touch targets',()=>{
 assert.ok(details.includes('heroFeature110:{position:'));
 assert.ok(details.includes('heroOrbit110:{position:'));
 assert.ok(details.includes("minHeight:52,alignItems:'center'"));
 assert.ok(details.includes('minHeight:50,backgroundColor:AM108.primarySoft'));
 assert.ok(details.includes('favoriteButton:{minHeight:44'));
 assert.ok(details.includes("heroShortcut66:{flexGrow:1,flexBasis:'46%',minWidth:120,minHeight:56"));
 assert.ok(details.includes('category:{fontSize:11,fontWeight:'));
 assert.ok(details.includes('numberOfLines={1} style={[styles.category,'));
});
test('v110 map, event title and back navigation stay accessible',()=>{
 assert.ok(details.includes('accessibilityRole="header" style={styles.title}'));
 assert.ok(details.includes('accessibilityLabel={backLabel}'));
 assert.ok(details.includes('onPress={onBack}'));
 assert.ok(details.includes('<MapView'));
 assert.ok(details.includes('<Marker coordinate='));
 assert.ok(details.includes('TILE_URL'));
 assert.ok(details.includes('accessibilityLabel="Get directions to activity"'));
});
test('v110 original category styles do not fetch or persist account data',()=>{
 assert.equal(activityCategoryVisual108('Yoga').symbol,'🏃');
 assert.equal(activityCategoryVisual108('Hiking').symbol,'🌿');
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('SecureStore'));
 assert.ok(!details.includes('axios'));
});
test('v110 Activity Details and shared design theme parse without syntax diagnostics',()=>{
 for(const [name,text,kind] of [
  ['ActivityDetailsPanel.tsx',details,ts.ScriptKind.TSX],
  ['activityMapTheme108.ts',source,ts.ScriptKind.TS],
 ]){
  const parsed=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
