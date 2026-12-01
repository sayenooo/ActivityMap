import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {mapQuickPage91} from '../mapQuickPicker91.ts';
import {browsableMapPins,relativeMapPinId} from '../mapPinBrowser40.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const helper=read('../mapQuickPicker91.ts');
const point=(id,latitude=37.55,longitude=127.07)=>({
 id,latitude,longitude,title:'Event '+id,location_name:'Campus field',
});
const pins=amount=>Array.from({length:amount},(_,i)=>point('pin-'+(i+1)));

test('v91 empty visible map cannot create a fake picker page',()=>{
 assert.deepEqual(mapQuickPage91([],null),{
  items:[],total:0,page:0,pages:0,startIndex:0,focusedIndex:-1,
 });
});
test('v91 a single authorized pin is the only quick choice',()=>{
 const a=point('a'),result=mapQuickPage91([a],null);
 assert.deepEqual(result.items,[a]);
 assert.equal(result.total,1);
 assert.equal(result.page,1);
 assert.equal(result.pages,1);
 assert.equal(result.focusedIndex,-1);
});
test('v91 five exact pins fit on one page',()=>{
 const source=pins(5),result=mapQuickPage91(source,'pin-5');
 assert.deepEqual(result.items.map(x=>x.id),source.map(x=>x.id));
 assert.equal(result.page,1);
 assert.equal(result.pages,1);
 assert.equal(result.startIndex,0);
 assert.equal(result.focusedIndex,4);
});
test('v91 focused sixth pin moves selection to next bounded page',()=>{
 const result=mapQuickPage91(pins(9),'pin-6');
 assert.equal(result.page,2);
 assert.equal(result.pages,2);
 assert.equal(result.startIndex,5);
 assert.equal(result.total,9);
 assert.deepEqual(result.items.map(x=>x.id),['pin-6','pin-7','pin-8','pin-9']);
});
test('v91 focused last pin uses final page without losing map position',()=>{
 const result=mapQuickPage91(pins(13),'pin-13');
 assert.equal(result.page,3);
 assert.equal(result.pages,3);
 assert.equal(result.startIndex,10);
 assert.deepEqual(result.items.map(x=>x.id),['pin-11','pin-12','pin-13']);
 assert.equal(result.focusedIndex,12);
});
test('v91 no focus begins with first page instead of guessing one',()=>{
 const result=mapQuickPage91(pins(12),null);
 assert.equal(result.page,1);
 assert.deepEqual(result.items.map(x=>x.id),['pin-1','pin-2','pin-3','pin-4','pin-5']);
 assert.equal(result.focusedIndex,-1);
});
test('v91 hidden or stale map focus returns to first safe page',()=>{
 const result=mapQuickPage91(pins(9),'deleted-pin');
 assert.equal(result.page,1);
 assert.equal(result.focusedIndex,-1);
 assert.deepEqual(result.items.map(x=>x.id),pins(5).map(x=>x.id));
});
test('v91 invalid coordinates and repeated pin IDs are excluded',()=>{
 const a=point('a'),b=point('b',37.61,127.03);
 const input=[point('off',91,127),a,point('off2',37,181),
  point('a',37.59,127.09),b,point('bad',NaN,127)];
 const result=mapQuickPage91(input,'b');
 assert.deepEqual(result.items,[a,b]);
 assert.equal(result.total,2);
 assert.equal(result.focusedIndex,1);
 assert.deepEqual(result.items,browsableMapPins(input));
});
test('v91 invalid page size fails closed without reading any hidden pin',()=>{
 for(const n of [0,-1,9,1.5,NaN,Infinity,undefined+'px']){
  assert.equal(mapQuickPage91(pins(10),null,n).total,0,String(n));
 }
});
test('v91 customized valid page size is still capped to eight',()=>{
 const four=mapQuickPage91(pins(9),'pin-9',4);
 assert.equal(four.page,3);
 assert.equal(four.startIndex,8);
 assert.deepEqual(four.items.map(x=>x.id),['pin-9']);
 const eight=mapQuickPage91(pins(9),'pin-9',8);
 assert.equal(eight.page,2);
 assert.equal(eight.items.length,1);
});
test('v91 invalid or absent pin collection produces no preview',()=>{
 for(const input of [null,undefined,{},false,'not-an-array',7])
  assert.equal(mapQuickPage91(input,null).total,0);
});
test('v91 picker leaves original authorized events and order untouched',()=>{
 const source=pins(8),before=JSON.stringify(source);
 const result=mapQuickPage91(source,'pin-7');
 assert.equal(JSON.stringify(source),before);
 assert.notEqual(result.items,source);
 assert.deepEqual(result.items.map(x=>x.id),['pin-6','pin-7','pin-8']);
});
test('v91 changing focus selects the appropriate page without new data',()=>{
 const source=pins(11);
 assert.equal(mapQuickPage91(source,'pin-2').page,1);
 assert.equal(mapQuickPage91(source,'pin-7').page,2);
 assert.equal(mapQuickPage91(source,'pin-11').page,3);
 assert.equal(mapQuickPage91(source,'pin-2').page,1);
});
test('v91 existing Prev/Next can reach every pin, including beyond first five',()=>{
 const source=pins(12);
 let id=null;
 const selected=[];
 for(let i=0;i<12;i++){
  id=relativeMapPinId(source,id,1);
  selected.push(id);
 }
 assert.deepEqual(selected,source.map(x=>x.id));
 assert.equal(relativeMapPinId(source,id,1),'pin-1');
});
test('v91 picker is driven only by current visible filtered public results',()=>{
 assert.ok(app.includes('mapQuickPage91(exploreResults, mapFocusId)'));
 assert.ok(helper.includes("import {browsableMapPins} from './mapPinBrowser40.ts'"));
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
 assert.ok(app.includes('filterFavoriteActivities('));
 assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
});
test('v91 optional horizontal picker follows native map and precedes selected banner',()=>{
 const picker=app.indexOf('{mapIsReady && quickMapPage91.total > 0 && <View style={styles.mapQuickPicker91}>');
 const banner=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>');
 const map=app.indexOf('<MapView ref={exploreMapRef}');
 assert.ok(map>0&&picker>map&&banner>picker);
 assert.ok(app.includes('{mapPickerExpanded94 && <>'));
 assert.ok(app.includes('<ScrollView key={quickMapPage91.page} horizontal'));
});
test('v91 each individual chip focuses its exact validated pin without navigating',()=>{
 const start=app.indexOf('{mapIsReady && quickMapPage91.total > 0');
 const end=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>',start);
 const section=app.slice(start,end);
 assert.ok(section.includes('quickMapPage91.items.map(pin => <Pressable key={pin.id}'));
 assert.ok(section.includes('accessibilityLabel={'));
 assert.ok(section.includes('accessibilityState={{selected:mapFocusId===pin.id}}'));
 assert.ok(section.includes('onPress={()=>setMapFocusId(pin.id)}'));
 assert.ok(!section.includes('openActivityDetails('));
 assert.ok(!section.includes('toggleFavorite('));
 assert.ok(!section.includes('joinLeaveSelectedActivity('));
});
test('v91 visible labels use actual title and venue, never made-up distance',()=>{
 const start=app.indexOf('{mapIsReady && quickMapPage91.total > 0');
 const end=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>',start);
 const section=app.slice(start,end);
 assert.ok(section.includes('numberOfLines={1}>{pin.title}</Text>'));
 assert.ok(section.includes('{pin.location_name}'));
 assert.ok(section.includes('Page {quickMapPage91.page} of {quickMapPage91.pages}'));
 assert.ok(!/km away|miles away|near you|spots left/i.test(section));
});
test('v91 picker is bounded for iPhone and accessible with a selected state',()=>{
 assert.ok(app.includes('mapQuickPickerChip91:{minWidth:142,maxWidth:172,minHeight:58'));
 assert.ok(app.includes('key={quickMapPage91.page} horizontal'));
 assert.ok(app.includes('showsHorizontalScrollIndicator={false}'));
 assert.ok(app.includes('mapQuickPickerSelected91'));
 assert.ok(app.includes('accessibilityRole="button"'));
});
test('v91 original Details/Save/Show-all actions and map camera remain',()=>{
 assert.ok(app.includes('onPress={() => openActivityDetails(focusedMapActivity, '));
 assert.ok(app.includes('void toggleFavorite(focusedMapActivity.id)'));
 assert.ok(app.includes('onPress={showAllVisiblePins}'));
 assert.ok(app.includes('onPress={() => browseMapPin(1)}'));
 assert.ok(app.includes('onPress={() => browseMapPin(-1)}'));
 assert.ok(app.includes('animateToRegion(target, 350)'));
 assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
});
test('v91 no GPS, private-data storage, new API, or backend writes',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
  'expo-location','/join','setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v91 existing App and map helpers parse as TypeScript and TSX',()=>{
 for(const [name,content,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['mapQuickPicker91.ts',helper,ts.ScriptKind.TS],
 ]){
  const parsed=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
