import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const launcher=read('../../scripts/start_mobile_demo_windows.ps1');
const before=app.indexOf('{mapIsReady && quickMapPage91.total > 0 && <Pressable');
const picker=app.indexOf('{mapIsReady && quickMapPage91.total > 0 && <View style={styles.mapQuickPicker91}>');
const preview=app.indexOf('{focusedMapActivity && <View style={styles.mapFocusBanner}>');
const nativeMap=app.indexOf('<MapView ref={exploreMapRef}');
const toggler=app.slice(before,picker);
const strip=app.slice(picker,preview);

test('v94 optional pin picker is collapsed on initial render',()=>{
 assert.ok(app.includes('const [mapPickerExpanded94, setMapPickerExpanded94] = useState(false);'));
});
test('v94 a real accessible disclosure precedes the optional event strip',()=>{
 assert.ok(nativeMap>=0&&before>nativeMap&&picker>before&&preview>picker);
 assert.ok(toggler.includes('accessibilityRole="button"'));
 assert.ok(toggler.includes('accessibilityLabel="Toggle map event strip"'));
 assert.ok(toggler.includes('accessibilityState={{expanded:mapPickerExpanded94}}'));
});
test('v94 disclosure toggles instead of resetting typed search or filters',()=>{
 assert.ok(toggler.includes('onPress={()=>setMapPickerExpanded94(expanded=>!expanded)}'));
 for(const value of ['setSearch(','setCategory(','setTimeFilter(',
   'setFavoritesOnly(','setRegistrationOpenOnly(','api(','fetch(']){
  assert.ok(!toggler.includes(value),value);
 }
});
test('v94 does not expose picker until native map is ready and a pin exists',()=>{
 assert.ok(toggler.startsWith('{mapIsReady && quickMapPage91.total > 0 && <Pressable'));
 assert.ok(toggler.includes('{mapPickerExpanded94 && <>'));
 assert.ok(app.includes('{mapIsReady && quickMapPage91.total > 0 && <View style={styles.mapQuickPicker91}>'));
});
test('v94 collapsed event strip does not hide the native map itself',()=>{
 assert.ok(strip.includes('</>}'));
 const endGate=app.indexOf('</>}',picker);
 assert.ok(endGate>picker&&endGate<preview&&nativeMap<before);
 assert.ok(app.indexOf('</MapView>',nativeMap)<before);
 assert.ok(app.indexOf('{mapPickerExpanded94 && <>',before)>before);
});
test('v94 a focused event preview is outside the optional strip',()=>{
 const endGate=app.indexOf('</>}',picker);
 assert.ok(preview>endGate);
 assert.ok(app.includes("activityCardFacts89(focusedMapActivity, discoveryNow)"));
 assert.ok(app.includes('focusedMapFacts93?.statusLabel'));
 assert.ok(app.includes('focusedMapFacts93?.durationLabel'));
});
test('v94 existing map selection and Details remain available when folded',()=>{
 assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
 assert.ok(app.includes('onPress={() => setMapFocusId(a.id)}'));
 assert.ok(app.includes("onPress={() => openActivityDetails(focusedMapActivity, 'explore')}"));
 assert.ok(app.includes('onPress={showFocusedInList93}'));
});
test('v94 browse button remains outside the collapsed optional strip',()=>{
 const toolbar=app.indexOf("{exploreMode === 'map' && <View style={styles.mapToolbar}>");
 assert.ok(toolbar>0&&toolbar<before);
 const section=app.slice(toolbar,before);
 assert.ok(section.includes('accessibilityLabel="Browse visible map activities"'));
 assert.ok(section.includes('onPress={() => browseMapPin(1)}'));
 assert.ok(section.includes('onPress={showAllVisiblePins}'));
});
test('v94 existing quick picker still selects a verified event, when expanded',()=>{
 assert.ok(strip.includes('quickMapPage91.items.map(pin => <Pressable key={pin.id}'));
 assert.ok(strip.includes('onPress={()=>setMapFocusId(pin.id)}'));
 assert.ok(strip.includes('accessibilityState={{selected:mapFocusId===pin.id}}'));
 assert.ok(app.includes('mapQuickPage91(exploreResults, mapFocusId)'));
});
test('v94 page jump controls remain within optional picker',()=>{
 assert.ok(strip.includes('accessibilityLabel="Previous five map events"'));
 assert.ok(strip.includes('accessibilityLabel="Next five map events"'));
 assert.ok(strip.includes('onPress={()=>jumpMapPickerPage92(-1)}'));
 assert.ok(strip.includes('onPress={()=>jumpMapPickerPage92(1)}'));
});
test('v94 quick strip count is singular or plural from verified map model',()=>{
 assert.ok(toggler.includes("quickMapPage91.total===1?'pin':'pins'"));
 assert.ok(toggler.includes("quickMapPage91.total}"));
 assert.ok(!toggler.includes("spots left"));
});
test('v94 44-point tap target does not consume excess vertical screen space',()=>{
 assert.ok(app.includes('mapPickerToggle94:{minHeight:44'));
 assert.ok(app.includes('paddingVertical:7'));
 assert.ok(toggler.includes('style={styles.mapPickerToggle94}'));
});
test('v94 map disclosure is not rendered as a nested Pressable',()=>{
 assert.equal((toggler.match(/<Pressable\b/g)||[]).length,1);
 assert.equal((toggler.match(/<\/Pressable>/g)||[]).length,1);
});
test('v94 shorter Explore subtitle is visible without release boilerplate',()=>{
 assert.ok(app.includes('<Text style={styles.exploreSubheading}>Find your next plan.</Text>'));
 assert.ok(!app.includes('<Text style={styles.exploreSubheading}>Find something worth showing up for. ·'));
});
test('v94 legacy launcher markers remain in source without dominating UI',()=>{
 for(const token of ['Explore v18.0','Search v20.0','Map v21.0',
  'Map v22.0','Cards v23.0','Filters v24.0','Compact Filters v25.0'])
  assert.ok(app.includes(token),token);
 assert.ok(launcher.includes("expectedExploreMarker"));
 assert.ok(launcher.includes("expectedSearchMarker"));
 assert.ok(launcher.includes("expectedCompactMarker"));
});
test('v94 keeps original compact filters and quick discover controls intact',()=>{
 assert.ok(app.includes('setFiltersExpanded(expanded => !expanded)'));
 assert.ok(app.includes('const [filtersExpanded, setFiltersExpanded] = useState(false);'));
 assert.ok(app.includes('<View style={styles.quickDiscover90}>'));
 assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
 assert.ok(app.includes('filterFavoriteActivities('));
});
test('v94 UI has no new permissions, background monitoring, or private data fetch',()=>{
 for(const forbidden of ['expo-location','requestForegroundPermissions','setInterval('])
  assert.ok(!toggler.includes(forbidden));
 assert.ok(!app.includes('expo-location'));
});
test('v94 JSX still parses when the optional picker is wrapped in a fragment',()=>{
 const tree=ts.createSourceFile('App.tsx',app,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[]);
});
