import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {organizerPublicPreview53} from '../organizerPublicPreview53.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../organizerPublicPreview53.ts');
const visual=read('../OrganizerCardReview53.tsx');
const card=read('../ExploreActivityCard.tsx');
const organizer=read('../OrganizerPanel.tsx');
const scheduleReview=read('../organizerScheduleReview52.ts');
const start='2026-11-20T09:00:00+09:00';
const end='2026-11-20T11:00:00+09:00';
const make=(changes={})=>({
  title:'Lacrosse meetup',description:'Bring your stick',
  category:'Sports',locationName:'Sejong sports field',
  latitude:'37.5503',longitude:'127.0731',startAt:start,endAt:end,
  capacity:'12',registrationOpen:true,attendanceEnabled:false,checkInMode:'STANDARD',
  checkInOpensAt:'',checkInClosesAt:'',...changes,
});
const preview=(draft=make(),startAt=start,endAt=end,editing=null)=>
  organizerPublicPreview53(draft,startAt,endAt,editing);

test('v53 builds real Explore-card fields from the current organizer draft',()=>{
  const result=preview();
  assert.deepEqual(result.issues,[]);
  assert.deepEqual(result.activity,{
    id:'draft-preview',status:'ACTIVE',title:'Lacrosse meetup',description:'Bring your stick',
    category:'Sports',location_name:'Sejong sports field',
    start_at:start,end_at:end,capacity:12,registration_open:true,
    attendance_enabled:false,check_in_mode:'STANDARD',
  });
  assert.equal(result.duration,'2h');
});

test('All visible text is normalized like the existing submit payload',()=>{
  const result=preview(make({title:'  Morning run  ',category:'  Sports  ',
    locationName:'   Field gate   ',description:'  Bring water  '}));
  assert.equal(result.activity.title,'Morning run');
  assert.equal(result.activity.category,'Sports');
  assert.equal(result.activity.location_name,'Field gate');
  assert.equal(result.activity.description,'Bring water');
});

test('Optional empty capacity means no limit, without fabricated participant counts',()=>{
  const result=preview(make({capacity:'',description:''}));
  assert.equal(result.activity.capacity,null);
  assert.equal(result.activity.description,'');
  assert.ok(!JSON.stringify(result).includes('spots left'));
});

test('Malformed, negative, fractional or unsafe capacity cannot pretend to be unlimited',()=>{
  for(const capacity of ['0','-2','1.5','oops','999999999999999999999']){
    const result=preview(make({capacity}));
    assert.equal(result.activity,null,capacity);
    assert.ok(result.issues.includes('capacity'),capacity);
  }
});

test('Missing public fields do not render a fake complete card',()=>{
  const result=preview(make({title:' ',locationName:' ',category:' '}));
  assert.equal(result.activity,null);
  assert.deepEqual(result.issues,['activity title','category','location']);
  assert.ok(preview(make({title:'X'.repeat(121)})).issues.includes('activity title'));
  assert.ok(preview(make({description:'x'.repeat(3001)})).issues.includes('description'));
});

test('Incomplete, invalid and reversed schedules cannot appear as a valid preview',()=>{
  assert.deepEqual(preview(make(),null,end).issues,['start / end time']);
  assert.equal(preview(make(),start,null).activity,null);
  assert.equal(preview(make(),'invalid',end).activity,null);
  assert.equal(preview(make(),end,start).activity,null);
  assert.equal(preview(make(),start,start).activity,null);
});

test('The card retains timezone-aware instant strings, including crossing midnight',()=>{
  const overnight='2026-11-20T23:00:00+09:00';
  const next='2026-11-21T01:30:00+09:00';
  const result=preview(make(),overnight,next);
  assert.equal(result.activity.start_at,overnight);
  assert.equal(result.activity.end_at,next);
  assert.equal(result.duration,'2h 30m');
});

test('Edits show the actual event identifier, and closed registration stays closed',()=>{
  const result=preview(make({registrationOpen:false}),start,end,{id:'real-id',status:'ACTIVE'});
  assert.equal(result.activity.id,'real-id');
  assert.equal(result.activity.registration_open,false);
});

test('Cancelled and completed events never pretend to be discoverable or open',()=>{
  for(const status of ['CANCELLED','COMPLETED']){
    const result=preview(make(),start,end,{id:'existing',status});
    assert.equal(result.activity.registration_open,false);
    assert.match(result.visibilityNote,/not currently listed in Explore/);
    assert.ok(result.visibilityNote.toLowerCase().includes(status.toLowerCase()));
  }
});

test('Changing attendance and registration updates the same card without saved state',()=>{
  const result=preview(make({attendanceEnabled:true,registrationOpen:false}));
  assert.equal(result.activity.attendance_enabled,true);
  assert.equal(result.activity.registration_open,false);
  assert.match(result.visibilityNote,/server confirmation/);
});

test('A test-mode draft is carried to the preview with an explicit note',()=>{
  const result=preview(make({attendanceEnabled:true,checkInMode:'TEST'}));
  assert.equal(result.activity.check_in_mode,'TEST');
  assert.ok(visual.includes('User check (test): every card is accepted, no check-in window.'));
});

test('Preview never mutates the original draft and does not submit anything',()=>{
  const draft=make(); const before={...draft};
  preview(draft);
  assert.deepEqual(draft,before);
  for(const forbidden of ['fetch(', 'request<', '/activities', 'expo-', 'SecureStore',
    'setInterval(', 'setTimeout(']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
});

test('Preview renders the exact Explore card, not a second outdated design',()=>{
  assert.ok(visual.includes('<ExploreActivityCard activity={preview.activity}'));
  assert.ok(visual.includes('onOpen={()=>undefined} preview now={now}'));
  assert.ok(card.includes('const cardContent = <>'));
  assert.ok(card.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
  assert.ok(card.includes('onPress={() => onOpen(activity)}'));
  assert.ok(card.includes('!preview && !compact && <View style={styles.cardActions95}>'));
  assert.ok(card.includes('!!onShowOnMap && <Pressable accessibilityRole="button"'));
  assert.ok(card.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
  assert.ok(card.includes('activityTimeBadge(activity, now)'));
  assert.ok(card.includes('displayEventTime(activity.start_at)'));
  assert.ok(visual.includes('PREVIEW ONLY'));
  assert.ok(visual.includes('does not publish, register anyone'));
});

test('Step 3 uses live draft and validated local calendar inputs, not stale snapshots',()=>{
  assert.ok(organizer.includes("Preview before publishing"));
  assert.ok(organizer.includes('<OrganizerPublicPreview53 draft={draft}'));
  assert.ok(organizer.includes('startAt={reviewSchedule?.start??null}'));
  assert.ok(organizer.includes('endAt={reviewSchedule?.end??null}'));
  assert.ok(organizer.includes('editing={editing} now={clock}'));
  assert.ok(organizer.includes('resolveLocalTime(timeInputs.startAt,draft.startAt'));
  assert.ok(organizer.includes('resolveLocalTime(timeInputs.endAt,draft.endAt'));
  assert.ok(organizer.includes('validateActivityDraft(normalized, editing)'));
  assert.ok(organizer.includes('Schedule check · ActivityMap only'));
  assert.ok(organizer.includes('needsScheduleAcknowledgement'));
  assert.ok(organizer.includes('Acknowledge schedule warning'));
  assert.ok(scheduleReview.includes('findOrganizerScheduleConflicts52('));
});

test('Read-only preview does not change real Explore routes, card actions or API paths',()=>{
  assert.ok(card.includes('accessibilityLabel={`View activity: ${activity.title}`}'));
  assert.ok(card.includes('onPress={() => onShowOnMap(activity)}'));
  assert.ok(card.includes('activityCardFacts89(activity, now)'));
  assert.ok(card.includes('facts89.statusLabel'));
  assert.ok(!visual.includes('Alert.alert('));
  assert.ok(!visual.includes('onPress='));
});
