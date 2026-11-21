import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {mapPickerPageTarget92} from '../mapPickerPage92.ts';
import {mapQuickPage91} from '../mapQuickPicker91.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const source=read('../mapPickerPage92.ts');
const app=read('../App.tsx');
const p=(id,latitude=37.55,longitude=127.07)=>({
 id,latitude,longitude,title:'Activity '+id,location_name:'Field',
});
const pins=n=>Array.from({length:n},(_,i)=>p('a'+(i+1)));
const nav=()=>app.slice(app.indexOf('{quickMapPage91.pages>1&&<View style={styles.mapQuickPageNav92}>'),
 app.indexOf('            </View>}',app.indexOf('{quickMapPage91.pages>1&&<View style={styles.mapQuickPageNav92}>')));

test('v92 empty results never yield a page target',()=>{
 assert.equal(mapPickerPageTarget92([],null,1),null);
 assert.equal(mapPickerPageTarget92([],null,-1),null);
});
test('v92 one page has no next or previous page',()=>{
 for(const n of [1,3,5]){
  assert.equal(mapPickerPageTarget92(pins(n),null,1),null);
  assert.equal(mapPickerPageTarget92(pins(n),'a1',-1),null);
 }
});
test('v92 next page jumps directly to sixth pin',()=>{
 const result=mapPickerPageTarget92(pins(12),'a3',1);
 assert.equal(result,'a6');
 assert.equal(mapQuickPage91(pins(12),result).page,2);
});
test('v92 second to third page jumps directly to eleventh pin',()=>{
 assert.equal(mapPickerPageTarget92(pins(12),'a8',1),'a11');
});
test('v92 previous page jumps to page start, never the last pin of prior page',()=>{
 assert.equal(mapPickerPageTarget92(pins(12),'a9',-1),'a1');
 assert.equal(mapPickerPageTarget92(pins(12),'a12',-1),'a6');
});
test('v92 first page prev and last page next are disabled by model',()=>{
 assert.equal(mapPickerPageTarget92(pins(12),'a1',-1),null);
 assert.equal(mapPickerPageTarget92(pins(12),'a12',1),null);
});
test('v92 exactly ten pins has two pages, not three',()=>{
 assert.equal(mapPickerPageTarget92(pins(10),'a1',1),'a6');
 assert.equal(mapPickerPageTarget92(pins(10),'a6',1),null);
 assert.equal(mapPickerPageTarget92(pins(10),'a6',-1),'a1');
});
test('v92 no focus starts on first page; previous remains disabled',()=>{
 assert.equal(mapPickerPageTarget92(pins(12),null,-1),null);
 assert.equal(mapPickerPageTarget92(pins(12),null,1),'a6');
});
test('v92 stale or hidden focus cannot expose a filtered-out pin',()=>{
 const only=pins(12).filter(x=>x.id!=='a6');
 assert.equal(mapPickerPageTarget92(only,'a6',-1),null);
 assert.equal(mapPickerPageTarget92(only,'a6',1),'a7');
 assert.ok(!only.some(x=>x.id==='a6'));
});
test('v92 malformed coordinates do not count toward page boundaries',()=>{
 const input=[p('bad',91,127),...pins(6),p('bad2',37,200)];
 assert.equal(mapPickerPageTarget92(input,'a4',1),'a6');
 assert.equal(mapPickerPageTarget92(input,'a6',-1),'a1');
});
test('v92 duplicated IDs are counted once, same as v91',()=>{
 const input=[p('a1'),p('a1',37.7,127.5),...pins(6).slice(1)];
 assert.equal(mapPickerPageTarget92(input,'a2',1),'a6');
});
test('v92 invalid list or page size cannot produce an accidental action',()=>{
 for(const value of [null,undefined,{},false,'bad',1])
  assert.equal(mapPickerPageTarget92(value,null,1),null);
 for(const size of [0,-2,9,1.3,Infinity,NaN])
  assert.equal(mapPickerPageTarget92(pins(9),'a1',1,size),null);
});
test('v92 unsupported runtime direction is a no-op',()=>{
 for(const direction of [0,2,-2,NaN,'next'])
  assert.equal(mapPickerPageTarget92(pins(9),'a1',direction),null);
});
test('v92 page target cannot mutate original filtered results',()=>{
 const values=pins(12),original=JSON.stringify(values);
 const id=mapPickerPageTarget92(values,'a1',1);
 assert.equal(id,'a6');
 assert.equal(JSON.stringify(values),original);
});
test('v92 custom page size navigates exactly to first pin on target page',()=>{
 assert.equal(mapPickerPageTarget92(pins(9),'a2',1,3),'a4');
 assert.equal(mapPickerPageTarget92(pins(9),'a4',1,3),'a7');
 assert.equal(mapPickerPageTarget92(pins(9),'a9',-1,3),'a4');
 assert.equal(mapPickerPageTarget92(pins(9),'a5',1,8),'a9');
});
test('v92 new actions appear in existing map picker, not over native map',()=>{
 const start=app.indexOf('{quickMapPage91.pages>1&&<View style={styles.mapQuickPageNav92}>');
 const end=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>');
 assert.ok(start>0&&end>start);
 const section=app.slice(start,end);
 assert.ok(section.includes('Previous five map events'));
 assert.ok(section.includes('Next five map events'));
 assert.ok(section.includes('Page {quickMapPage91.page} of {quickMapPage91.pages}'));
});
test('v92 disabled states match the first/last page and no wrapping',()=>{
 const section=nav();
 assert.ok(section.includes('disabled={quickMapPage91.page<=1}'));
 assert.ok(section.includes('disabled={quickMapPage91.page>=quickMapPage91.pages}'));
 assert.ok(section.includes('accessibilityState={{disabled:quickMapPage91.page<=1}}'));
 assert.ok(section.includes('accessibilityState={{disabled:quickMapPage91.page>=quickMapPage91.pages}}'));
});
test('v92 tapping page nav only selects existing validated public map pin',()=>{
 assert.ok(app.includes('mapPickerPageTarget92(exploreResults, mapFocusId, direction)'));
 assert.ok(app.includes('if (id) setMapFocusId(id);'));
 assert.ok(app.includes('onPress={()=>jumpMapPickerPage92(-1)}'));
 assert.ok(app.includes('onPress={()=>jumpMapPickerPage92(1)}'));
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('SecureStore'));
 assert.ok(!source.includes('/join'));
});
test('v92 buttons are 44pt or larger and stay accessible',()=>{
 assert.ok(app.includes('mapQuickPageButton92:{minHeight:44'));
 assert.ok(app.includes('accessibilityRole="button"'));
 assert.ok(app.includes('accessibilityHint="Focus the first event on the next page"'));
 assert.ok(app.includes('accessibilityHint="Focus the first event on the previous page"'));
});
test('v92 map is still driven by authorized filtered Explore results',()=>{
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
 assert.ok(app.includes('filterFavoriteActivities('));
 assert.ok(app.includes('mapQuickPage91(exploreResults, mapFocusId)'));
 assert.ok(app.includes('onPress={showAllVisiblePins}'));
 assert.ok(app.includes('onPress={() => browseMapPin(1)}'));
 assert.ok(app.includes('onPress={() => browseMapPin(-1)}'));
 assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"));
});
test('v92 helper and App parse after adding adjacent-page controls',()=>{
 for(const [name,content,kind] of [
  ['mapPickerPage92.ts',source,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,content,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,'\n')),[],name);
 }
});
