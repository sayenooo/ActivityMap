import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACTIVITY_CATEGORIES, categoryCounts109} from '../categoryCounts109.ts';
import {filterDiscoverableActivities} from '../discovery.ts';
import {findVisibleMapFocus, viewportForVisibleActivities} from '../mapNavigation.ts';
import {browsableMapPins} from '../mapPinBrowser40.ts';
import {activityJoinJourney} from '../activityJoinJourney39.ts';

const now=Date.parse('2026-11-29T12:00:00Z');
const events=ACTIVITY_CATEGORIES.map((category,i)=>({
 id:'event-'+i, category, title:category+' meetup', description:'Demo',
 location_name:'Campus', latitude:37.55+i*.0001, longitude:127.07+i*.0001,
 start_at:'2026-11-29T14:00:00Z', end_at:'2026-11-29T15:30:00Z',
 capacity:8,status:'ACTIVE',registration_open:true,attendance_enabled:false,
}));
const filtered=category=>filterDiscoverableActivities(events,category,'',now);

for(const category of ACTIVITY_CATEGORIES){
 test(category+': list, count, map and join presentation agree',()=>{
  const rows=filtered(category);
  assert.equal(rows.length,1);
  assert.equal(categoryCounts109(filtered('')).get(category.toLowerCase()),1);
  assert.deepEqual(browsableMapPins(rows),rows);
  assert.equal(viewportForVisibleActivities(rows).kind,'single');
  assert.equal(findVisibleMapFocus(rows,rows[0].id),rows[0]);
  assert.equal(activityJoinJourney(rows[0],null,true,false,false,now).status,'guest');
  assert.equal(activityJoinJourney(rows[0],null,false,true,false,now).status,'loading');
  assert.equal(activityJoinJourney(rows[0],null,true,true,false,now).status,'available');
  assert.equal(activityJoinJourney({...rows[0],registration_open:false},null,true,true,false,now).status,'unavailable');
  assert.equal(activityJoinJourney(rows[0],null,true,true,true,now).status,'organizer');
  assert.equal(activityJoinJourney(rows[0],{left_at:null},true,true,false,now).status,'joined');
 });
}
test('switching category rejects stale focus; empty category has no pins',()=>{
 assert.equal(findVisibleMapFocus(filtered('Study'),filtered('Sports')[0].id),null);
 assert.equal(viewportForVisibleActivities(filtered('Empty')).kind,'empty');
 assert.equal(filtered('').length,10);
 assert.equal(viewportForVisibleActivities(filtered('')).kind,'multiple');
});
test('cancelled and expired events are absent from list and map; bad coordinates are not pins',()=>{
 const rows=filterDiscoverableActivities([
  {...events[0],status:'CANCELLED'},
  {...events[1],end_at:'2026-11-28T12:00:00Z'},
  {...events[2],latitude:NaN},
 ],'','',now);
 assert.equal(rows.length,1);
 assert.equal(browsableMapPins(rows).length,0);
 assert.equal(viewportForVisibleActivities(rows).kind,'empty');
});
test('Explore uses one filtered result set for cards, markers and map focus',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 assert.ok(app.includes('filterDiscoverableActivities(items, category, search, discoveryNow)'));
 assert.ok(app.includes('exploreResults.filter(hasValidActivityCoordinates).map(a => <Marker'));
 assert.ok(app.includes("exploreResults.slice(0, 3) : exploreResults.slice(0, visibleLimit)"));
 assert.ok(app.includes("onOpen={() => openActivityDetails(activity, 'explore')}"));
 assert.ok(app.includes('findVisibleMapFocus(exploreResults, mapFocusId)'));
});
