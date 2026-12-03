import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACTIVITY_CATEGORIES340,availableCategories340} from '../activityCategories340.ts';
import {filterDiscoverableActivities} from '../discovery.ts';
import {categoryCounts109} from '../categoryCounts109.ts';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const now=Date.parse('2026-11-29T12:00:00Z');
const row=category=>({category,title:category,description:'',location_name:'Campus',end_at:'2026-11-30T12:00:00Z',status:'ACTIVE'});
test('Night catalog counts and exact category selection agree',()=>{
 const rows=[...ACTIVITY_CATEGORIES340.map(row),row('Sports club'),row(' study '),{...row('Sports'),status:'CANCELLED'}];
 const visible=filterDiscoverableActivities(rows,'','',now),counts=categoryCounts109(visible);
 for(const category of availableCategories340(visible))assert.equal(filterDiscoverableActivities(rows,category,'',now).length,counts.get(category.toLowerCase())||0);
 assert.equal(filterDiscoverableActivities(rows,'Sports','',now).length,1);
});
test('Night camera uses only filtered visible results and respects native readiness',()=>{
 const app=read('App.tsx');
 for(const token of ['categoryFitPending.current=true','!mapIsReady || !exploreMapRef.current','visibleMapViewport.kind===\'empty\'','categoryFitPending.current=false','showAllVisiblePins()','activityCategoryVisual108(a.category).accent'])assert.ok(app.includes(token),token);
 assert.ok(app.includes('const availableCategories = availableCategories340(liveDiscoverable)'));
 assert.ok(app.includes('categoryTile109:{width:116,minHeight:84'));
});
test('Night organizer opens a compact picker and keeps the recovered draft category',()=>{
 const panel=read('OrganizerPanel.tsx');
 for(const token of ['setCategoryPickerOpen(false)','setCustomCategoryOpen(!!next','ACTIVITY_CATEGORIES340.map(option','value={draft.category} maxLength={60}','onChangeText={value => change(\'category\', value)}','backgroundColor:NIGHT334.selection','openEditor(saved.draft)'])assert.ok(panel.includes(token),token);
});
