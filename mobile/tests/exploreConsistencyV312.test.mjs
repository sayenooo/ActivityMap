import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ExploreReadEpoch312,nextDiscoveryDelay312} from '../exploreRefresh312.ts';
import {filterExploreJoinable} from '../exploreFilters.ts';
import {filterDiscoverableActivities} from '../discovery.ts';
const start=Date.parse('2026-11-27T09:00:00Z'),end=start+3600000;
const event={id:'a',status:'ACTIVE',registration_open:true,start_at:new Date(start).toISOString(),end_at:new Date(end).toISOString(),title:'Study',description:'Meet',category:'Study',location_name:'Campus'};
test('v312 registration closes at start, ongoing event remains discoverable',()=>{
 assert.deepEqual(filterExploreJoinable([event],true,start-1),[event]);
 assert.deepEqual(filterExploreJoinable([event],true,start),[]);
 assert.deepEqual(filterDiscoverableActivities([event],'','',start),[event]);
 assert.deepEqual(filterDiscoverableActivities([event],'','',end),[]);
});
test('v312 invalid schedule or clock cannot be joinable',()=>{
 for(const row of [{...event,start_at:'bad'},{...event,end_at:event.start_at},{...event,status:'CANCELLED'},{...event,registration_open:false}])
  assert.deepEqual(filterExploreJoinable([row],true,start-1),[]);
 assert.deepEqual(filterDiscoverableActivities([event],'','',NaN),[]);
 assert.deepEqual(filterDiscoverableActivities([null,event],'','',start),[event]);
});
test('v312 older read cannot replace a newer list or mutation invalidation',()=>{
 const epoch=new ExploreReadEpoch312(),a=epoch.begin(),b=epoch.begin();
 assert.equal(epoch.isCurrent(a),false);assert.equal(epoch.isCurrent(b),true);
 epoch.begin();assert.equal(epoch.isCurrent(b),false);
});
test('v312 schedule clock wakes at exact upcoming boundary',()=>{
 assert.equal(nextDiscoveryDelay312([event],start-50),50);
 assert.equal(nextDiscoveryDelay312([event],end-10),10);
 assert.equal(nextDiscoveryDelay312([],NaN),30000);
});
test('v312 app wires list ownership and terminal event removal',()=>{
 const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 for(const marker of ['nextDiscoveryDelay312(items,now)','exploreRead312.current.isCurrent(ticket)','exploreRead312.current.isCurrent(exploreTicket312)','setItems(previous=>previous.filter(item=>item.id!==activity.id))'])
  assert.ok(app.includes(marker),marker);
});
