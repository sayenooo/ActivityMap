import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {categoryCounts109,categoryCountText109,availableActivityCategories,ACTIVITY_CATEGORIES} from '../categoryCounts109.ts';
import {activityCategoryVisual108} from '../activityMapTheme108.ts';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const app=read('../App.tsx'),helper=read('../categoryCounts109.ts');

test('v109 counts only supplied publicly discoverable rows with existing category names',()=>{
 const data=[
  {id:'a',category:'Yoga'},{id:'b',category:'Yoga'},
  {id:'c',category:'Hiking'},{id:'d',category:'Museum'},
 ];
 const counts=categoryCounts109(data);
 assert.equal(counts.get('yoga'),2);
 assert.equal(counts.get('hiking'),1);
 assert.equal(counts.get('museum'),1);
 assert.equal(counts.size,3);
 assert.equal(counts.get('unknown'),undefined);
});

test('v109 case and surrounding whitespace collapse into a single category',()=>{
 const data=[{category:'  HiKiNg '},{category:'hiking'},{category:' HIKING'}];
 assert.deepEqual([...categoryCounts109(data).entries()],[['hiking',3]]);
});

test('v109 rejects malformed category values rather than rendering spoofed ones',()=>{
 const rows=[null,undefined,{category:null},{category:45},{category:{}},
  {category:' '},{category:'x'.repeat(121)},{category:'Valid'}];
 assert.deepEqual([...categoryCounts109(rows).entries()],[['valid',1]]);
});

test('v109 zero or malformed collections do not invent counts',()=>{
 assert.deepEqual([...categoryCounts109([])],[]);
 assert.deepEqual([...categoryCounts109(null)],[]);
 assert.deepEqual([...categoryCounts109({})],[]);
});

test('v109 category tally never mutates original event rows',()=>{
 const rows=Object.freeze([
  Object.freeze({category:'Sport'}),Object.freeze({category:'Sport'}),
 ]);
 const first=categoryCounts109(rows),second=categoryCounts109(rows);
 assert.equal(first.get('sport'),2);
 assert.equal(second.get('sport'),2);
 assert.equal(rows[0].category,'Sport');
 assert.notStrictEqual(first,second);
});

test('v109 shows truthful singular/plural and safe invalid counts',()=>{
 assert.equal(categoryCountText109(0),'0 activities');
 assert.equal(categoryCountText109(1),'1 activity');
 assert.equal(categoryCountText109(2),'2 activities');
 assert.equal(categoryCountText109(111),'111 activities');
 for(const count of [-1,NaN,Infinity,1.2,'2'])
  assert.equal(categoryCountText109(count),'0 activities');
});

test('v109 category visual marks share the established ActivityMap colors',()=>{
 assert.equal(activityCategoryVisual108('Hiking').symbol,'🌿');
 assert.equal(activityCategoryVisual108('Yoga').symbol,'🏃');
 assert.equal(activityCategoryVisual108('Museum').symbol,'🎨');
 assert.equal(activityCategoryVisual108('Coffee').symbol,'☕');
});

test('v109 live totals derive solely from existing discoverable API items',()=>{
 assert.ok(app.includes("const liveDiscoverable=filterDiscoverableActivities(items,'','',discoveryNow);"));
 assert.ok(app.includes('categoryCounts109(liveDiscoverable)'));
 assert.ok(app.includes('categoryTotals109.get(option.toLocaleLowerCase())||0'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('SecureStore'));
 assert.ok(!helper.includes('authToken'));
});

test('v109 counts are explicitly discoverable, not guaranteed open spots',()=>{
 assert.ok(app.includes('these are discoverable, not guaranteed spots.'));
 assert.ok(app.includes('categoryCountText109(liveDiscoverable.length)'));
 assert.ok(app.includes('categoryCountText109(count)'));
 assert.ok(!helper.includes('registration_open'));
});

test('v109 shelf includes one All category, fixed interests and existing custom options',()=>{
 assert.ok(app.includes('Find your vibe'));
 assert.ok(app.includes('availableCategories.length > 0'));
 assert.ok(app.includes('{availableCategories.map(option => {'));
 assert.ok(app.includes('style={[styles.chip,styles.categoryTile109,selectedChip&&styles.activeChip]}'));
 assert.ok(app.includes('styles.categoryIcon109,{backgroundColor:visual.tint}'));
});

test('v109 existing category selection remains wired to same existing filter state',()=>{
 assert.ok(app.includes("onPress={() => selectExploreCategory(option)}"));
 assert.ok(app.includes("onPress={() => selectExploreCategory('')}"));
 assert.ok(app.includes('accessibilityState={{selected:selectedChip}}'));
 assert.ok(app.includes('accessibilityState={{selected:!category}}'));
 assert.ok(app.includes('accessibilityLabel="Clear selected activity category"'));
});

test('v109 selected category shows accurate filtered result count',()=>{
 assert.ok(app.includes('Showing {category} · {exploreResults.length} matching'));
 assert.ok(app.includes("exploreResults.length===1?'activity':'activities'"));
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
 assert.ok(app.includes('filterExploreJoinable(chronologicalResults, registrationOpenOnly, discoveryNow)'));
});

test('v109 shelf supports a narrow iPhone with horizontal scrolling and bounded cards',()=>{
 assert.ok(app.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
 assert.ok(app.includes('keyboardShouldPersistTaps="handled"'));
 assert.ok(app.includes('categoryTile109:{width:108,minHeight:100'));
 assert.ok(app.includes('categoryIcon109:{width:34,height:34'));
 assert.ok(app.includes('numberOfLines={2}>{option}</Text>'));
});

test('v109 existing map/List switching, search and details are untouched',()=>{
 assert.ok(app.includes("<DiscoverHero108 total={exploreResults.length}"));
 assert.ok(app.includes("onMap={()=>setExploreMode('map')}"));
 assert.ok(app.includes("onList={()=>{setExploreMode('list');setVisibleLimit(20);}}"));
 assert.ok(app.includes('onPress={() => openActivityDetails(activity, \'explore\')}'));
 assert.ok(app.includes('onChangeText={value => { setSearch(value); setVisibleLimit(20); }}'));
 assert.ok(app.includes("onPress={() => selectExploreCategory('')}"));
});

test('v109 privacy-safe category helper does not navigate or persist anything',()=>{
 for(const prohibited of ['expo-location','fetch(','SecureStore','async ','setItem','POST','user_id']){
  assert.ok(!helper.includes(prohibited),prohibited);
 }
});

test('v109 new and touched source parse as TypeScript/TSX',()=>{
 for(const [filename,source,kind] of [
  ['categoryCounts109.ts',helper,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],filename);
 }
});

test('catalog keeps every standard category visible with zero or sports-only inventory',()=>{
 assert.deepEqual(availableActivityCategories([]),[...ACTIVITY_CATEGORIES]);
 assert.deepEqual(availableActivityCategories([{category:' SPORTS '}]),[...ACTIVITY_CATEGORIES]);
 assert.equal(categoryCountText109(categoryCounts109([{category:'Sports'}]).get('study')||0),'0 activities');
});
test('catalog preserves custom categories without duplicate standard or custom names',()=>{
 assert.deepEqual(availableActivityCategories([{category:' study '},{category:'Hiking'},{category:' hiking '},{category:'Chess'}]),[...ACTIVITY_CATEGORIES,'Chess','Hiking']);
 assert.ok(app.includes('availableActivityCategories('));
});
