import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {managementActionCurrent314} from '../managementAction314.ts';
const ticket={epoch:1,requestId:5,eventId:'A'};
const current={...ticket,isForeground:true,status:'ACTIVE'};
test('v314 current active management view accepts response',()=>{
 assert.equal(managementActionCurrent314(ticket,current),true);
});
test('v314 closed, switched, or reopened view rejects late mutation',()=>{
 for(const change of [{eventId:null},{eventId:'B'},{requestId:6}])
  assert.equal(managementActionCurrent314(ticket,{...current,...change}),false);
});
test('v314 token/account/background epoch changes invalidate old actions',()=>{
 for(const change of [{epoch:2},{epoch:3},{isForeground:false},{status:'CANCELLED'},{status:'COMPLETED'}])
  assert.equal(managementActionCurrent314(ticket,{...current,...change}),false);
});
test('v314 confirmation and station result are guarded by current management ownership',()=>{
 const src=readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
 const arrival=src.slice(src.indexOf('function confirmArrival('),src.indexOf('async function assignStation('));
 const station=src.slice(src.indexOf('async function assignStation('),src.indexOf('const canCheckIn ='));
 assert.ok(arrival.includes('canConfirmArrival(stateContext310.current.selected, latestPerson, Date.now())'));
 assert.ok(arrival.includes('if (!currentManagement314(ticket)) return;'));
 assert.ok(station.includes('!current.stationsLoaded||!latestStation'));
 assert.ok(station.indexOf('if(!currentManagement314(ticket))return;')>station.indexOf("await request('/stations/"));
 assert.ok(station.indexOf('if(!currentManagement314(ticket))return;')<station.indexOf("Alert.alert('Station assigned'"));
 assert.ok(station.includes('()=>currentManagement314(ticket)'));
});
