import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {filterExploreTime} from '../exploreFilters.ts';
import {summarizeExploreFilters} from '../compactExploreFilters.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const filters=read('../exploreFilters.ts');
const summary=read('../compactExploreFilters.ts');
const now=Date.parse('2026-11-19T11:00:00Z');
const item=(id,start_at,end_at)=>({id,start_at,end_at});

test('v90 Now displays only events whose interval contains the actual instant',()=>{
 const input=[
  item('ongoing','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z'),
  item('future','2026-11-19T11:00:01Z','2026-11-19T12:00:00Z'),
  item('expired','2026-11-19T09:00:00Z','2026-11-19T10:59:59Z'),
 ];
 assert.deepEqual(filterExploreTime(input,'now',now).map(x=>x.id),['ongoing']);
});
test('v90 start instant inclusive, end instant exclusive',()=>{
 const event=item('a','2026-11-19T11:00:00Z','2026-11-19T12:00:00Z');
 assert.deepEqual(filterExploreTime([event],'now',now),[event]);
 assert.deepEqual(filterExploreTime([event],'now',Date.parse(event.end_at)),[]);
});
test('v90 Now handles events overlapping device-local midnight correctly',()=>{
 const start=new Date(2026,10,19,23,30);
 const end=new Date(2026,10,20,1,0);
 const middle=new Date(2026,10,20,0,15);
 const activity=item('night',start.toISOString(),end.toISOString());
 assert.deepEqual(filterExploreTime([activity],'now',middle.getTime()),[activity]);
 assert.deepEqual(filterExploreTime([activity],'now',end.getTime()),[]);
});
test('v90 malformed, reversed and zero-length intervals cannot be live',()=>{
 const input=[
  item('bad-start','broken','2026-11-19T12:00:00Z'),
  item('bad-end','2026-11-19T10:00:00Z','broken'),
  item('reversed','2026-11-19T12:00:00Z','2026-11-19T10:00:00Z'),
  item('equal','2026-11-19T11:00:00Z','2026-11-19T11:00:00Z'),
 ];
 assert.deepEqual(filterExploreTime(input,'now',now),[]);
});
test('v90 invalid clock fails closed for Now, Today and Week',()=>{
 const activity=item('a','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z');
 for(const time of [NaN,Infinity,-Infinity]){
  for(const filter of ['now','today','week'])
   assert.deepEqual(filterExploreTime([activity],filter,time),[]);
 }
});
test('v90 unknown time filter cannot accidentally show unfiltered activities',()=>{
 const activity=item('a','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z');
 assert.deepEqual(filterExploreTime([activity],'unsupported',now),[]);
});
test('v90 Now never mutates incoming list or its event objects',()=>{
 const input=[
  item('a','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z'),
  item('b','2026-11-19T11:30:00Z','2026-11-19T12:00:00Z'),
 ];
 const before=JSON.stringify(input);
 const visible=filterExploreTime(input,'now',now);
 assert.equal(visible.length,1);
 assert.equal(JSON.stringify(input),before);
 assert.notEqual(visible,input);
});
test('v90 ongoing and registration state are intentionally independent',()=>{
 const closed={...item('closed','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z'),
  registration_open:false};
 assert.equal(filterExploreTime([closed],'now',now).length,1);
 assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
});
test('v90 Now does not change semantics of existing Today or 7-day filters',()=>{
 const running=item('running','2026-11-19T10:00:00Z','2026-11-19T12:00:00Z');
 const later=item('later','2026-11-20T11:00:00Z','2026-11-20T12:00:00Z');
 assert.deepEqual(filterExploreTime([running,later],'today',now).map(x=>x.id),['running']);
 assert.deepEqual(filterExploreTime([running,later],'week',now).map(x=>x.id),['running','later']);
 assert.equal(filterExploreTime([running,later],'all',now).length,2);
});
test('v90 compact filter summary honestly labels Now and other active settings',()=>{
 assert.deepEqual(summarizeExploreFilters('now',false,'relevance'),
  {activeCount:1,text:'Happening now'});
 assert.deepEqual(summarizeExploreFilters('now',true,'soonest'),
  {activeCount:3,text:'Happening now · Registration open · Soonest'});
 assert.deepEqual(summarizeExploreFilters('all',false,'relevance'),
  {activeCount:0,text:'Any time · Best match'});
});
test('v90 quick discover is directly below search and before quick matches',()=>{
 const search=app.indexOf('<View style={styles.exploreSearchRow}>');
 const quick=app.indexOf('<View style={styles.quickDiscover90}>',search);
 const matches=app.indexOf('{quickMatches.length > 0',quick);
 assert.ok(search>=0&&quick>search&&matches>quick);
 assert.ok(app.includes('Quick discover'));
 assert.ok(app.includes('matching {exploreResults.length===1'));
});
test('v90 time shortcuts expose three independently selectable filters',()=>{
 const section=app.slice(app.indexOf('<View style={styles.quickDiscover90}>'),
  app.indexOf('{quickMatches.length > 0'));
 for(const token of ["['now','⚡ Happening now']","['today','☀ Today']",
   "['week','🗓 Next 7 days']","accessibilityState={{selected:timeFilter===value}}",
   "setTimeFilter(current=>current===value?'all':value)"]){
  assert.ok(section.includes(token),token);
 }
});
test('v90 registration shortcut is a real switch with no capacity promise',()=>{
 const section=app.slice(app.indexOf('<View style={styles.quickDiscover90}>'),
  app.indexOf('{quickMatches.length > 0'));
 assert.ok(section.includes('accessibilityRole="switch"'));
 assert.ok(section.includes('accessibilityState={{checked:registrationOpenOnly}}'));
 assert.ok(section.includes('setRegistrationOpenOnly(current=>!current)'));
 assert.ok(section.includes('Registration does not guarantee a free place'));
});
test('v90 exact result count and explicit list jump share existing filtered pipeline',()=>{
 assert.ok(app.includes('const exploreResults = sortExploreResults('));
 assert.ok(app.includes('filterExploreTime(visible, timeFilter, discoveryNow)'));
 assert.ok(app.includes("exploreMode==='map'&&exploreResults.length>0"));
 assert.ok(app.includes("onPress={()=>{setExploreMode('list');setVisibleLimit(20);}}"));
 assert.ok(app.includes('See matching events in List'));
});
test('v90 quick filters do not erase typed search, category, or favorites',()=>{
 const section=app.slice(app.indexOf('<View style={styles.quickDiscover90}>'),
  app.indexOf('{quickMatches.length > 0'));
 assert.ok(!section.includes('setSearch('));
 assert.ok(!section.includes('setCategory('));
 assert.ok(!section.includes('setFavoritesOnly('));
 assert.ok(section.includes('setMapFocusId(null)'));
 assert.ok(section.includes('setVisibleLimit(20)'));
});
test('v90 accessible minimum 44-point controls without nested Pressables',()=>{
 assert.ok(app.includes('quickDiscoverChip90:{minHeight:44'));
 assert.ok(app.includes('quickDiscoverList90:{minHeight:44'));
 const section=app.slice(app.indexOf('<View style={styles.quickDiscover90}>'),
  app.indexOf('{quickMatches.length > 0'));
 assert.equal((section.match(/<Pressable/g)||[]).length,3);
 assert.equal((section.match(/<\/Pressable>/g)||[]).length,3);
});
test('v90 expanded settings and old Map/List actions stay intact',()=>{
 assert.ok(app.includes("['all', 'Any time'], ['today', 'Today'], ['week', 'Next 7 days']"));
 assert.ok(app.includes("['now','Happening now']"));
 assert.ok(app.includes('accessibilityLabel="Map view"'));
 assert.ok(app.includes('accessibilityLabel="List view"'));
 assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
 assert.ok(app.includes('accessibilityLabel="Clear Explore filters"'));
});
test('v90 adds no GPS, storage, background service or private API for quick filters',()=>{
 const quick=app.slice(app.indexOf('<View style={styles.quickDiscover90}>'),
  app.indexOf('{quickMatches.length > 0'));
 for(const source of [filters,summary,quick]){
  for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
   'expo-location','setInterval(','/join'])
   assert.ok(!source.includes(forbidden),forbidden);
 }
});
test('v90 App.tsx remains valid TSX after inserting horizontal shortcut row',()=>{
 const parsed=ts.createSourceFile('App.tsx',app,
  ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[]);
});
