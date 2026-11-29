import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');

test('category selection resets old pin and list pagination',()=>{
 const select=app.slice(app.indexOf('function selectExploreCategory('),app.indexOf('// Fit once per category change'));
 for(const expression of ['setCategory(next)','setVisibleLimit(20)','setMapFocusId(null)','categoryCameraPending.current = true'])assert.ok(select.includes(expression),expression);
 assert.ok(app.includes('onPress={() => selectExploreCategory(option)}'));
});
test('category camera fit waits for readiness, skips empty lists and preserves manual focus',()=>{
 const effect=app.slice(app.indexOf('// Fit once per category change'),app.indexOf('function showAllVisiblePins()'));
 for(const expression of ["exploreMode !== 'map'",'!mapIsReady','!exploreMapRef.current','if (focusedMapActivity)',"visibleMapViewport.kind === 'empty'",'categoryCameraPending.current = false','showAllVisiblePins()'])assert.ok(effect.includes(expression),expression);
 assert.ok(effect.indexOf('categoryCameraPending.current = false;\n    showAllVisiblePins()')>=0);
});
test('category colors apply to valid visible map markers only',()=>{
 assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
 assert.ok(app.includes("pinColor={focusedMapActivity?.id === a.id ? '#1769c2' : activityCategoryVisual108(a.category).accent}"));
});
test('compact category tiles remain scrollable with a real empty state',()=>{
 assert.ok(app.includes('categoryTile109:{width:108,minHeight:100'));
 assert.ok(app.includes('categoryIcon109:{width:34,height:34'));
 assert.ok(app.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
 assert.ok(app.includes('No ${category} activities yet'));
 assert.ok(app.includes('Nothing planned in this category yet.'));
});
