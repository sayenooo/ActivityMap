import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {activityCardFacts89} from '../activityCardFacts89.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const card=read('../ExploreActivityCard.tsx');
const helper=read('../activityCardFacts89.ts');
const preview=read('../OrganizerCardReview53.tsx');
const now=Date.parse('2026-11-19T10:00:00Z');
const event=(changes={})=>({
 id:'11111111-1111-4111-8111-111111111111',
 title:'Evening Lacrosse',description:'Practice with friends',
 location_name:'Campus sports ground',category:'Sports',
 status:'ACTIVE',registration_open:true,capacity:12,attendance_enabled:false,
 start_at:'2026-11-20T11:00:00Z',end_at:'2026-11-20T13:30:00Z',
 ...changes,
});

test('v89 upcoming event describes registration without promising open slots',()=>{
 const facts=activityCardFacts89(event(),now);
 assert.equal(facts.statusLabel,'Registration open');
 assert.equal(facts.statusTone,'open');
 assert.equal(facts.showAvailabilityNote,true);
 assert.equal(facts.durationLabel,'2h 30m');
 assert.equal(facts.capacityLabel,'Capacity 12');
});
test('v89 closed registration is not marked open',()=>{
 const facts=activityCardFacts89(event({registration_open:false}),now);
 assert.equal(facts.statusLabel,'Registration closed');
 assert.equal(facts.statusTone,'closed');
 assert.equal(facts.showAvailabilityNote,false);
});
test('v89 capacity is a limit and never a calculated free-place number',()=>{
 assert.equal(activityCardFacts89(event({capacity:null}),now).capacityLabel,'No capacity limit');
 for(const cap of [0,-1,2.5,NaN,Infinity,'8',undefined])
  assert.equal(activityCardFacts89(event({capacity:cap}),now).capacityLabel,'Capacity unavailable');
 assert.equal(activityCardFacts89(event({capacity:1}),now).capacityLabel,'Capacity 1');
 assert.ok(!/spots left|seats available|attending now/i.test(helper));
});
test('v89 cancelled and completed state takes precedence',()=>{
 for(const [status,label] of [['CANCELLED','Cancelled'],['COMPLETED','Completed']]){
  const facts=activityCardFacts89(event({status}),now);
  assert.equal(facts.statusLabel,label);
  assert.equal(facts.statusTone,'closed');
  assert.equal(facts.showAvailabilityNote,false);
 }
});
test('v89 event expires at its real end instant',()=>{
 const end=Date.parse(event().end_at);
 assert.equal(activityCardFacts89(event(),end-1).statusLabel,'Registration closed');
 assert.equal(activityCardFacts89(event(),end).statusLabel,'Event ended');
 assert.equal(activityCardFacts89(event(),end+1).showAvailabilityNote,false);
});
test('v301 ongoing event has closed registration regardless of old flag',()=>{
 const start=Date.parse(event().start_at);
 assert.equal(activityCardFacts89(event(),start+1).statusLabel,'Registration closed');
 assert.equal(activityCardFacts89(event({registration_open:false}),start+1).statusLabel,'Registration closed');
});
test('v89 unknown status or missing boolean never implies open',()=>{
 for(const status of ['UNKNOWN',undefined,''])
  assert.equal(activityCardFacts89(event({status}),now).statusLabel,'Registration unavailable');
 for(const registration_open of [null,'true',undefined,1])
  assert.equal(activityCardFacts89(event({registration_open}),now).statusLabel,'Registration unavailable');
});
test('v89 invalid, equal or reversed schedules never imply registration',()=>{
 for(const changes of [{start_at:'invalid'},{end_at:'invalid'},
  {start_at:event().end_at},{end_at:event().start_at},{start_at:''}]){
  const facts=activityCardFacts89(event(changes),now);
  assert.equal(facts.statusLabel,'Schedule unavailable');
  assert.equal(facts.durationLabel,'Duration unavailable');
  assert.equal(facts.showAvailabilityNote,false);
 }
});
test('v89 invalid clock never claims active registration',()=>{
 for(const time of [NaN,Infinity,-Infinity,undefined]){
  const facts=activityCardFacts89(event(),time);
  assert.equal(facts.statusLabel,'Schedule unavailable');
  assert.equal(facts.showAvailabilityNote,false);
 }
});
test('v89 cancelled event is cancelled even when timestamp invalid',()=>{
 assert.equal(activityCardFacts89(event({status:'CANCELLED',start_at:'bad'}),NaN).statusLabel,'Cancelled');
});
test('v89 thirty and sixty-minute events are displayed accurately',()=>{
 assert.equal(activityCardFacts89(event({end_at:'2026-11-20T11:30:00Z'}),now).durationLabel,'30m');
 assert.equal(activityCardFacts89(event({end_at:'2026-11-20T12:00:00Z'}),now).durationLabel,'1h');
});
test('v89 duration works across overnight and full-day intervals',()=>{
 assert.equal(activityCardFacts89(event({end_at:'2026-11-21T12:00:00Z'}),now).durationLabel,'1d 1h');
 assert.equal(activityCardFacts89(event({end_at:'2026-11-21T11:00:00Z'}),now).durationLabel,'1d');
});
test('v89 tiny duration does not invent a full minute',()=>{
 assert.equal(activityCardFacts89(event({end_at:'2026-11-20T11:00:20Z'}),now).durationLabel,'Duration unavailable');
});
test('v89 one card is shared by Explore and organizer preview',()=>{
 assert.ok(card.includes('activityCardFacts89(activity, now)'));
 for(const fact of ['facts89.statusLabel','facts89.durationLabel','facts89.capacityLabel'])
  assert.ok(card.includes(fact),fact);
 assert.ok(preview.includes('<ExploreActivityCard activity={preview.activity}'));
 assert.ok(card.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
});
test('v89 full date and venue support two lines on small screens',()=>{
 assert.ok(card.includes('numberOfLines={2}>📅 {displayEventTime(activity.start_at)}'));
 assert.ok(card.includes('numberOfLines={2}>📍 {activity.location_name}'));
 assert.ok(card.includes("info: { color: '#4f657e', fontSize: 12, lineHeight: 18 }"));
});
test('v89 accessibility and 44-point map touch target remain',()=>{
 assert.ok(card.includes('Activity registration:'));
 assert.ok(card.includes('Activity capacity limit:'));
 assert.ok(card.includes('View activity:'));
 assert.ok(card.includes('Show on map'));
 assert.ok(card.includes('minHeight: 44'));
});
test('v89 no implicit joining or sending and existing card actions work',()=>{
 assert.ok(card.includes('onPress={() => onOpen(activity)}'));
 assert.ok(card.includes('onPress={() => onShowOnMap(activity)}'));
 assert.ok(card.includes('!preview && !compact && <View style={styles.cardActions95}>'));
 assert.ok(card.includes('!!onShowOnMap && <Pressable accessibilityRole="button"'));
 assert.ok(card.includes('onPress={() => onOpen(activity)}'));
 assert.ok(card.includes('onPress={() => onShowOnMap(activity)}'));
 for(const bad of ['fetch(', 'api(', '/join', 'SecureStore','AsyncStorage','setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v89 card remains parseable TSX with no extra permissions',()=>{
 const parsed=ts.createSourceFile('ExploreActivityCard.tsx',card,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,'\n')),[]);
 assert.ok(!card.includes('expo-location'));
 assert.ok(!card.includes('expo-calendar'));
});
