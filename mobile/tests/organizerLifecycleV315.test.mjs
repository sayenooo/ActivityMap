import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ExploreReadEpoch312} from '../exploreRefresh312.ts';
test('v315 confirmed mutations invalidate pending organized-list reads',()=>{
 const epoch=new ExploreReadEpoch312(),read=epoch.begin();
 epoch.begin();
 assert.equal(epoch.isCurrent(read),false);
 const after=epoch.begin();
 assert.equal(epoch.isCurrent(after),true);
});
test('v315 newest manual refresh wins over initial load',()=>{
 const epoch=new ExploreReadEpoch312(),initial=epoch.begin(),manual=epoch.begin();
 assert.equal(epoch.isCurrent(initial),false);
 assert.equal(epoch.isCurrent(manual),true);
});
test('v315 organized list gates initial and manual success/failure on the shared epoch',()=>{
 const src=readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
 const initial=src.slice(src.indexOf('// A rotated access token'),src.indexOf('let active=true;\n    setJoinedSchedules'));
 const manual=src.slice(src.indexOf('async function refreshOrganized()'),src.indexOf('async function showDetails('));
 assert.ok(initial.includes('!active||!organizedReads315.current.isCurrent(ticket)'));
 assert.ok(initial.includes('active&&organizedReads315.current.isCurrent(ticket)'));
 assert.equal(manual.split('if(!organizedReads315.current.isCurrent(ticket))return;').length-1,2);
 assert.ok(manual.includes('setOrganizedLoaded(false);setOrganizedLoadFailed(true)'));
});
test('v315 save and terminal actions invalidate old reads before patching local state',()=>{
 const src=readFileSync(new URL('../OrganizerPanel.tsx',import.meta.url),'utf8');
 for(const [start,end,write] of [
 ['async function save()','function changeState(','setOrganized(previous => [saved,'],
 ['function changeState(','function confirmArrival(','setOrganized(previous=>previous.map']
 ]){
  const part=src.slice(src.indexOf(start),src.indexOf(end));
  const invalidate=part.indexOf('organizedReads315.current.begin()');
  assert.ok(invalidate>part.indexOf('await request'));
  assert.ok(part.indexOf(write)>invalidate);
  assert.ok(part.includes('setScheduleAcknowledged(false)'));
 }
 assert.ok(src.includes('detailsRequestId.current += 1; organizedReads315.current.begin();'));
 assert.ok(src.includes('organizedScope315.current.token!==token'));
});
