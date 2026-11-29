import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterDiscoverableActivities} from '../discovery.ts';
import {ACTIVITY_CATEGORIES,categoryCounts109,availableActivityCategories} from '../categoryCounts109.ts';
import {activityCategoryVisual108} from '../activityMapTheme108.ts';
const now=Date.parse('2026-11-29T12:00:00Z');
const event=(category,status='ACTIVE')=>({title:category,description:'',location_name:'Campus',category,status,end_at:'2026-11-30T12:00:00Z'});
test('category counts and exact selection agree; inactive rows remain hidden',()=>{
 const items=[event('Sports'),event('sports club'),event(' STUDY '),event('Study','CANCELLED')];
 const visible=filterDiscoverableActivities(items,'','',now);
 const counts=categoryCounts109(visible);
 for(const category of availableActivityCategories(visible)){
  assert.equal(filterDiscoverableActivities(items,category,'',now).length,counts.get(category.toLocaleLowerCase())||0);
 }
 assert.equal(visible.length,3);
});
test('every standard category has a dedicated visual',()=>{
 for(const category of ACTIVITY_CATEGORIES)assert.notEqual(activityCategoryVisual108(category).symbol,'✦');
});
