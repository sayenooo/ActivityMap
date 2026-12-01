import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {forwardGroupWritable233} from '../forwardGroupWindow233.ts';
import {chatWindowOpen119,chatClosesAt119} from '../chatWindow119.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const picker=read('../ForwardMessagePicker.tsx');
const old=read('./messageForward.test.mjs');
const helper=read('../forwardGroupWindow233.ts');
const begin='2026-11-20T10:00:00Z',end='2026-11-23T10:00:00Z';
const cutoff=Date.parse(end);
const group=(status='COMPLETED')=>({status,start_at:begin,end_at:end,cancelled_at:null});
test('v300 COMPLETED is never writable before its end',()=>assert.equal(forwardGroupWritable233(group(),Date.parse(end)-1),false));
test('v300 COMPLETED is not writable in the former grace period',()=>assert.equal(forwardGroupWritable233(group(),cutoff+19*3600_000),false));
test('v233 COMPLETED is excluded at the exact close instant',()=>assert.equal(forwardGroupWritable233(group(),cutoff),false));
test('v300 COMPLETED is excluded after scheduled end',()=>assert.equal(forwardGroupWritable233(group(),cutoff+1),false));
test('v233 ACTIVE remains available until close',()=>assert.equal(forwardGroupWritable233(group('ACTIVE'),cutoff-1),true));
test('v300 ACTIVE closes at exact scheduled end',()=>assert.equal(forwardGroupWritable233(group('ACTIVE'),cutoff),false));
test('v233 CANCELLED must never be offered as a write target',()=>assert.equal(forwardGroupWritable233({...group('CANCELLED'),cancelled_at:begin},Date.parse(begin)+1),false));
test('v233 missing cancelled timestamp never creates writable cancelled group',()=>assert.equal(forwardGroupWritable233(group('CANCELLED'),Date.parse(begin)),false));
test('v233 missing group returns false',()=>assert.equal(forwardGroupWritable233(null,Date.parse(begin)),false));
test('v233 unknown status is rejected',()=>assert.equal(forwardGroupWritable233(group('UNKNOWN'),Date.parse(begin)),false));
test('v233 invalid start fails closed',()=>assert.equal(forwardGroupWritable233({...group(),start_at:'bad'},Date.parse(begin)),false));
test('v233 invalid end fails closed',()=>assert.equal(forwardGroupWritable233({...group(),end_at:'bad'},Date.parse(begin)),false));
test('v233 reversed event interval fails closed',()=>assert.equal(forwardGroupWritable233({...group(),start_at:'2026-11-24T10:00:00Z'},Date.parse(begin)),false));
test('v233 invalid current time fails closed',()=>{for(const now of [NaN,Infinity,-Infinity])assert.equal(forwardGroupWritable233(group(),now),false);});
test('v233 timezone offsets preserve exact close instant',()=>assert.equal(forwardGroupWritable233({...group('ACTIVE'),end_at:'2026-11-23T19:00:00+09:00'},cutoff-1),true));
test('v233 forward cutoff matches existing inbox chatWindow119 helper',()=>{
 assert.equal(chatClosesAt119(group('ACTIVE')),cutoff);
 assert.equal(chatClosesAt119(group('COMPLETED')),null);
 for(const status of ['ACTIVE','COMPLETED','CANCELLED'])
  for(const now of [cutoff-1,cutoff,cutoff+1])assert.equal(forwardGroupWritable233(group(status),now),chatWindowOpen119(group(status),now));
});
test('v233 App requires same eligibility before any Forward POST',()=>{
 const forward=app.slice(app.indexOf('async function sendForwardText('),app.indexOf('function openActivityDetails('));
 const policy=forward.indexOf('forwardGroupWritable233(row.activity,Date.now())');
 const post=forward.indexOf('const saved=await api<Message>(');
 assert.ok(policy>=0&&post>policy);
});
test('v300 Forward modal lists only eligible groups using same helper',()=>{
 assert.ok(picker.includes('forwardGroupWritable233(row.activity,now233)'));
 assert.ok(picker.includes('},[groups,directs,now233]);'));
 assert.ok(!picker.includes("row.activity.status==='ACTIVE'"));
});
test('v233 Forward modal re-evaluates eligibility while open',()=>{
 assert.ok(picker.includes('const [now233,setNow233]=useState(()=>Date.now());'));
 assert.ok(picker.includes('setInterval(()=>setNow233(Date.now()),15_000)'));
 assert.ok(picker.includes('return ()=>clearInterval(timer)'));
});
test('v233 Send guard checks actual time before submitting',()=>{
 const src=picker.slice(picker.indexOf('async function send(){'),picker.indexOf('return <Modal'));
 const clock=src.indexOf('forwardGroupWritable233(row.activity,Date.now())');
 const send=src.indexOf('await onSend(destination232,forwardContent(text))');
 assert.ok(clock>=0&&send>clock);
 assert.ok(src.includes('setChosen(null);'));
});
test('v233 Forward source tests use shared policy helper',()=>{
 assert.ok(old.includes('forwardGroupWritable233(row.activity,now233)'));
 assert.ok(old.includes('forwardGroupWritable233(row.activity,Date.now())'));
});
test('v233 unchanged DM forwarding does not depend on group status',()=>{
 assert.ok(picker.includes('directs.filter(validDirectInbox)'));
 assert.ok(app.includes('`/me/direct-messages/${encodeURIComponent(target.id)}`'));
});
test('v233 helper and picker retain TS/TSX syntax',()=>{
 for(const [path,source,kind] of [
 ['forwardGroupWindow233.ts',helper,ts.ScriptKind.TS],
 ['ForwardMessagePicker.tsx',picker,ts.ScriptKind.TSX],
 ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
