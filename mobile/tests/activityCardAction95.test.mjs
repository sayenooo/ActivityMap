import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {activityCardAction95} from '../activityCardAction95.ts';
import {activityCardFacts89} from '../activityCardFacts89.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const card=read('../ExploreActivityCard.tsx');
const action=read('../activityCardAction95.ts');
const details=read('../ActivityDetailsPanel.tsx');
const app=read('../App.tsx');
const now=Date.parse('2026-11-19T10:00:00Z');
const activity=(change={})=>({
 start_at:'2026-11-20T09:00:00Z',
 end_at:'2026-11-20T10:30:00Z',
 status:'ACTIVE',
 registration_open:true,
 capacity:12,
 ...change,
});

test('v95 active upcoming registration prompts a safe review, not instant joining',()=>{
 assert.deepEqual(activityCardAction95(activity(),now),{
  label:'Check registration',tone:'available',
  hint:'Opens activity details to review current participation and join separately.',
 });
});
test('v95 a registration flag does not promise remaining capacity',()=>{
 const result=activityCardAction95(activity({capacity:1}),now);
 assert.equal(result.label,'Check registration');
 assert.ok(result.hint.includes('join separately'));
 assert.ok(!/seats available|spots left|guaranteed/i.test(result.label));
});
test('v95 closed registration gets neutral View details action',()=>{
 const result=activityCardAction95(activity({registration_open:false}),now);
 assert.equal(result.label,'View details');
 assert.equal(result.tone,'neutral');
});
test('v95 cancelled and completed events never offer Check registration',()=>{
 for(const status of ['CANCELLED','COMPLETED']){
  const result=activityCardAction95(activity({status}),now);
  assert.equal(result.label,'View details');
  assert.equal(result.tone,'neutral');
 }
});
test('v95 ended event is not advertised as open even when old API flag is true',()=>{
 const end=Date.parse(activity().end_at);
 assert.equal(activityCardAction95(activity(),end).label,'View details');
 assert.equal(activityCardAction95(activity(),end+1).label,'View details');
 assert.equal(activityCardAction95(activity(),end-1).label,'View details');
});
test('v301 registration closes at the scheduled start despite a stale open flag',()=>{
 const start=Date.parse(activity().start_at);
 assert.equal(activityCardAction95(activity(),start-1).label,'Check registration');
 assert.equal(activityCardAction95(activity(),start).label,'View details');
 assert.equal(activityCardAction95(activity(),start+1).label,'View details');
});
test('v95 missing, false or forged registration cannot advertise open sign-up',()=>{
 for(const registration_open of [undefined,null,false,'true',1]){
  assert.equal(activityCardAction95(activity({registration_open}),now).label,'View details');
 }
});
test('v95 unknown status does not become an active event',()=>{
 for(const status of ['UNKNOWN',undefined,'ACTIVE ',null])
  assert.equal(activityCardAction95(activity({status}),now).tone,'neutral');
});
test('v95 missing clock or bad event interval fails closed',()=>{
 for(const time of [NaN,Infinity,undefined]){
  assert.equal(activityCardAction95(activity(),time).label,'View details');
 }
 for(const update of [{start_at:'bad'}, {end_at:'bad'},
   {start_at:'2026-11-20T11:00:00Z'},{end_at:'2026-11-20T09:00:00Z'}]){
  assert.equal(activityCardAction95(activity(update),now).label,'View details');
 }
});
test('v95 action agrees with the existing v89 status presentation source',()=>{
 const states=[
  activity(),
  activity({registration_open:false}),
  activity({status:'CANCELLED'}),
  activity({status:'COMPLETED'}),
 ];
 for(const event of states){
  const facts=activityCardFacts89(event,now);
  const result=activityCardAction95(event,now);
  assert.equal(result.tone==='available',
    facts.statusTone==='open'&&facts.statusLabel==='Registration open');
 }
});
test('v95 full list card adds a separate prominent review CTA',()=>{
 assert.ok(card.includes('const action95 = activityCardAction95(activity, now);'));
 assert.ok(card.includes('!preview && !compact && <View style={styles.cardActions95}>'));
 assert.ok(card.includes('accessibilityLabel={`${action95.label}: ${activity.title}`}'));
 assert.ok(card.includes('accessibilityHint={action95.hint}'));
 assert.ok(card.includes('onPress={() => onOpen(activity)}'));
});
test('v95 opening CTA does not directly call Join, create attendance or mutate API',()=>{
 for(const bad of ['fetch(', 'api(', '/join','onJoinLeave','SecureStore','AsyncStorage'])
  assert.ok(!action.includes(bad),bad);
 const section=card.slice(card.indexOf('{!preview && !compact && <View style={styles.cardActions95}>'),
   card.indexOf('const styles = StyleSheet.create('));
 assert.ok(!section.includes('joinOrConfirmLeave('));
 assert.ok(!section.includes('onJoinLeave('));
});
test('v95 actual joining remains the deliberate, server-authorized Details action',()=>{
 assert.ok(details.includes('onPress={joinOrConfirmLeave}'));
 assert.ok(details.includes("if (!canJoinActivity(activity, Date.now())) {"));
 assert.ok(details.includes('onJoinLeave();'));
 assert.ok(details.includes('membershipReady && !organizer'));
 assert.ok(details.includes("joined ? 'Leave activity' : 'Join activity'"));
});
test('v95 map action is an independent sibling with its original callback',()=>{
 const start=card.indexOf('{!preview && !compact && <View style={styles.cardActions95}>');
 const end=card.indexOf('</View>}',start);
 const section=card.slice(start,end);
 assert.ok(section.includes('!!onShowOnMap && <Pressable'));
 assert.ok(section.includes('onPress={() => onShowOnMap(activity)}'));
 assert.ok(section.includes('onPress={() => onOpen(activity)}'));
 assert.equal((section.match(/<Pressable\b/g)||[]).length,2);
 assert.equal((section.match(/<\/Pressable>/g)||[]).length,2);
});
test('v95 full list, compact map cards, and organizer preview remain distinct',()=>{
 assert.ok(card.includes('compact = false, preview = false'));
 assert.ok(card.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
 assert.ok(card.includes('!preview && !compact && <View style={styles.cardActions95}>'));
 assert.ok(app.includes("activity={activity} compact={exploreMode === 'map'} now={discoveryNow}"));
});
test('v95 compact preview does not acquire a clickable Join action',()=>{
 const start=card.indexOf('return <View style={[styles.card, compact && styles.compact]}>');
 const render=card.slice(start);
 assert.ok(render.includes('preview ? <View style={styles.cardBody}>{cardContent}</View>'));
 assert.ok(render.includes('!preview && !compact && <View style={styles.cardActions95}>'));
 assert.ok(render.includes('onPress={() => onOpen(activity)}'));
});
test('v95 touch targets and flexible row support narrow iPhones',()=>{
 // v108 made both buttons larger. Preserve the >=44pt guarantee without
 // asserting the old CSS whitespace or fixed 46pt button height.
 assert.match(card,/cardActions95:\s*\{\s*flexDirection:\s*'row',\s*flexWrap:\s*'wrap'/);
 for(const name of ['primaryAction95','showOnMapButton']){
  const style=card.match(new RegExp(name+'\\s*:\\s*\\{([^}]+)\\}'))?.[1];
  assert.ok(style,name+' style must exist');
  const height=Number(style.match(/minHeight:\s*(\d+)/)?.[1]);
  assert.ok(height>=44,name+' must be at least 44pt, got '+height);
 }
 assert.match(card,/primaryAction95:\s*\{\s*flex:\s*1\.35,\s*minWidth:\s*126/);
 assert.match(card,/showOnMapButton:\s*\{\s*flexDirection:\s*'row'/);
 assert.ok(card.includes('showOnMapInline95: { flex: 1, minWidth: 112'));
});
test('v95 truthful status and duration badges remain unchanged in card content',()=>{
 for(const value of ['facts89.statusLabel','facts89.durationLabel','facts89.capacityLabel',
   'Activity registration:','Activity capacity limit:'])
  assert.ok(card.includes(value),value);
 assert.ok(card.includes('displayEventTime(activity.start_at)'));
});
test('v95 no fake ratings, photos, user location or hidden permissions',()=>{
 for(const forbidden of ['expo-location','expo-calendar','requestForegroundPermissions',
  'setInterval(','rating:', 'placeholderImage'])
  assert.ok(!card.includes(forbidden),forbidden);
 assert.ok(!action.includes('fetch('));
});
test('v95 new helper and Explore card still parse TypeScript and TSX',()=>{
 for(const [name,content,kind] of [
  ['ExploreActivityCard.tsx',card,ts.ScriptKind.TSX],
  ['activityCardAction95.ts',action,ts.ScriptKind.TS],
 ]){
  const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
