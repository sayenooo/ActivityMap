import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {mapListTarget93} from '../mapListTarget93.ts';
import {activityCardFacts89} from '../activityCardFacts89.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const helper=read('../mapListTarget93.ts');
const point=(id,latitude=37.55,longitude=127.07)=>({
 id,latitude,longitude,title:'Real event '+id,location_name:'Campus',
 start_at:'2026-11-20T10:00:00Z',end_at:'2026-11-20T12:00:00Z',
 status:'ACTIVE',capacity:12,registration_open:true,
});
const pins=n=>Array.from({length:n},(_,i)=>point('a'+(i+1)));

test('v93 missing selection cannot create a fake list destination',()=>{
 const events=pins(3);
 for(const id of [null,undefined,'',' ','hidden',7,{},false])
  assert.equal(mapListTarget93(events,id),null);
});
test('v93 target must exist in the current filtered Explore results',()=>{
 const source=pins(5);
 assert.equal(mapListTarget93(source,'a6'),null);
 assert.deepEqual(mapListTarget93(source,'a4'),{id:'a4',index:3,visibleLimit:20});
});
test('v93 first 20 results remain on initial list page',()=>{
 const source=pins(41);
 assert.equal(mapListTarget93(source,'a1').visibleLimit,20);
 assert.equal(mapListTarget93(source,'a20').visibleLimit,20);
 assert.equal(mapListTarget93(source,'a21').visibleLimit,40);
});
test('v93 35th and 41st items open their actual pages',()=>{
 const source=pins(41);
 assert.deepEqual(mapListTarget93(source,'a35'),{id:'a35',index:34,visibleLimit:40});
 assert.deepEqual(mapListTarget93(source,'a41'),{id:'a41',index:40,visibleLimit:60});
});
test('v93 invalid coordinates never become valid map-to-list targets',()=>{
 const source=[point('badlat',91,127),point('badlng',37,181),
  point('nan',NaN,127),point('valid')];
 for(const id of ['badlat','badlng','nan'])
  assert.equal(mapListTarget93(source,id),null,id);
 assert.deepEqual(mapListTarget93(source,'valid'),{id:'valid',index:3,visibleLimit:20});
});
test('v93 duplicates cannot change the first validated exact index',()=>{
 const source=[point('a'),point('a'),point('b')];
 assert.deepEqual(mapListTarget93(source,'a'),{id:'a',index:0,visibleLimit:20});
 assert.deepEqual(mapListTarget93(source,'b'),{id:'b',index:2,visibleLimit:20});
});
test('v93 corrupt event rows and collection do not crash or navigate',()=>{
 for(const value of [null,undefined,{},false,7,'not-an-array'])
  assert.equal(mapListTarget93(value,'x'),null);
 assert.equal(mapListTarget93([null,undefined,point('real')],'real').index,2);
});
test('v93 rejects invalid and excessive pagination units',()=>{
 for(const n of [0,-1,101,1.5,NaN,Infinity,'20',undefined+'x'])
  assert.equal(mapListTarget93(pins(21),'a21',n),null,String(n));
});
test('v93 valid custom page size never invents a card',()=>{
 assert.deepEqual(mapListTarget93(pins(21),'a20',5),
  {id:'a20',index:19,visibleLimit:20});
 assert.deepEqual(mapListTarget93(pins(21),'a21',8),
  {id:'a21',index:20,visibleLimit:24});
});
test('v93 helper is pure and never mutates source results',()=>{
 const source=pins(40),before=JSON.stringify(source);
 const result=mapListTarget93(source,'a35');
 assert.equal(result.id,'a35');
 assert.equal(JSON.stringify(source),before);
});
test('v93 focused map preview reuses the truthful duration and registration model',()=>{
 const start=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>');
 const end=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusShortcuts93}>',start);
 const preview=app.slice(start,end);
 assert.ok(preview.includes('focusedMapFacts93?.statusLabel'));
 assert.ok(preview.includes('focusedMapFacts93?.durationLabel'));
 assert.ok(app.includes('activityCardFacts89(focusedMapActivity, discoveryNow)'));
 assert.ok(preview.includes('displayEventTime(focusedMapActivity.start_at)'));
 assert.ok(preview.includes('focusedMapActivity.location_name'));
 assert.ok(!preview.includes("registration_open ? 'Registration open'"));
});
test('v93 fact model never treats ended or cancelled events as open',()=>{
 const event=point('a');
 assert.equal(activityCardFacts89(event,Date.parse('2026-11-19T12:00:00Z')).statusLabel,'Registration open');
 assert.equal(activityCardFacts89(event,Date.parse(event.end_at)).statusLabel,'Event ended');
 assert.equal(activityCardFacts89({...event,status:'CANCELLED'},
  Date.parse('2026-11-19T12:00:00Z')).statusLabel,'Cancelled');
});
test('v93 map preview has two independent actions with no silent Join',()=>{
 const start=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusShortcuts93}>');
 const end=app.indexOf('{focusedMapActivity && focusedPinPosition.total > 1',start);
 const actions=app.slice(start,end);
 assert.ok(actions.includes('accessibilityLabel="Show selected map activity in list"'));
 assert.ok(actions.includes('onPress={showFocusedInList93}'));
 assert.ok(actions.includes('accessibilityLabel="Close selected map preview"'));
 assert.ok(actions.includes('setMapFocusId(null)'));
 assert.ok(!actions.includes('api('));
 assert.ok(!actions.includes('/join'));
 assert.equal((actions.match(/<Pressable/g)||[]).length,2);
});
test('v93 map-to-list navigation preserves exact filtering and pagination',()=>{
 assert.ok(app.includes('mapListTarget93(exploreResults,mapFocusId)'));
 assert.ok(app.includes('setVisibleLimit(current=>Math.max(current,target.visibleLimit))'));
 assert.ok(app.includes("setExploreMode('list')"));
 assert.ok(app.includes('filterFavoriteActivities('));
 assert.ok(app.includes('filterExploreJoinable('));
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
});
test('v93 selected-in-list banner has details, map return and dismiss',()=>{
 const start=app.indexOf("{exploreMode === 'list' && focusedMapActivity && <View style={styles.mapListReturn93}>");
 const end=app.indexOf('{!exploreResults.length ?',start);
 assert.ok(start>0&&end>start);
 const banner=app.slice(start,end);
 assert.ok(banner.includes('Selected from map'));
 assert.ok(banner.includes('focusedMapActivity.title'));
 assert.ok(banner.includes('focusedMapActivity.location_name'));
 assert.ok(banner.includes("openActivityDetails(focusedMapActivity,'explore')"));
 assert.ok(banner.includes('showActivityOnMap(focusedMapActivity)'));
 assert.ok(banner.includes('onPress={()=>setMapFocusId(null)}'));
});
test('v93 List selection only comes from currently authorized filtered event',()=>{
 assert.ok(app.includes('findVisibleMapFocus(exploreResults, mapFocusId)'));
 assert.ok(app.includes("exploreMode === 'list' && focusedMapActivity"));
 assert.ok(app.includes('setMapFocusId(null)'));
 assert.ok(app.includes("if (!findVisibleMapFocus(exploreResults, activity.id))"));
});
test('v93 action targets are at least 44 points and no nested Pressables',()=>{
 assert.ok(app.includes('mapFocusShortcutButton93:{flex:1,minHeight:44'));
 assert.ok(app.includes('mapListReturnButton93:{flex:1,minHeight:44'));
 assert.ok(app.includes('mapListReturnDismiss93:{minWidth:44,minHeight:44'));
 const start=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusShortcuts93}>');
 const end=app.indexOf('{focusedMapActivity && focusedPinPosition.total > 1',start);
 const actions=app.slice(start,end);
 assert.equal((actions.match(/<\/Pressable>/g)||[]).length,2);
});
test('v93 retains original Details, Save, Map Browser and page actions',()=>{
 for(const value of [
  "onPress={() => openActivityDetails(focusedMapActivity, 'explore')}",
  'void toggleFavorite(focusedMapActivity.id)',
  'relativeMapPinId(exploreResults, mapFocusId, direction)',
  'mapPickerPageTarget92(exploreResults, mapFocusId, direction)',
  'onPress={showAllVisiblePins}',
  'onPress={() => setMapFocusId(a.id)}',
 ])assert.ok(app.includes(value),value);
});
test('v93 Map to List requests one-time scroll to selected-event shortcut',()=>{
 assert.ok(app.includes('const pendingListScroll93 = useRef(false);'));
 assert.ok(app.includes('pendingListScroll93.current=true;'));
 const start=app.indexOf("{exploreMode === 'list' && focusedMapActivity && <View style={styles.mapListReturn93}");
 const end=app.indexOf('Selected from map',start);
 const section=app.slice(start,end);
 assert.ok(section.includes('onLayout={event=>'));
 assert.ok(section.includes('if(pendingListScroll93.current)'));
 assert.ok(section.includes('pendingListScroll93.current=false;'));
 assert.ok(section.includes('exploreSectionY.current+event.nativeEvent.layout.y-12'));
 assert.ok(section.includes('mainScrollRef.current?.scrollTo({y,animated:true})'));
});
test('v93 selected-list scroll reuses main app scroll rather than private APIs',()=>{
 const start=app.indexOf("{exploreMode === 'list' && focusedMapActivity && <View style={styles.mapListReturn93}");
 const end=app.indexOf('Selected from map',start);
 const section=app.slice(start,end);
 assert.ok(!section.includes('fetch('));
 assert.ok(!section.includes('setTimeout('));
 assert.ok(!section.includes('requestForegroundPermissions'));
 assert.ok(app.includes('onLayout={event => { exploreSectionY.current = event.nativeEvent.layout.y; }}'));
});
test('v93 helper never accesses network, private profiles or device permissions',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
   'expo-location','userId','/join','setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v93 new helper and App remain syntactically valid TypeScript',()=>{
 for(const [path,content,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['mapListTarget93.ts',helper,ts.ScriptKind.TS],
 ]){
  const tree=ts.createSourceFile(path,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],path);
 }
});
