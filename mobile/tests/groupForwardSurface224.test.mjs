import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {mayApplyGroupForward224} from '../groupForwardSurface224.ts';
import {nextGroupSendOwner202} from '../groupSendOwner202.ts';
import {revokeGroupHistory223} from '../groupHistoryClock221.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const source=read('../groupForwardSurface224.ts');
const nav=read('./joinedChatNavigation.test.mjs');
const resilience=read('./joinedChatResilience118.test.mjs');
const group=app.slice(app.indexOf('async function sendForwardText('),
 app.indexOf('function openActivityDetails(',app.indexOf('async function sendForwardText(')));
const start={
 destinationId:'A',visibleId:'A',chatOpen:true,chatRevision:3,historyRevision:10,
};

test('v224 a confirmed Forward may appear in the same open authorized group',()=>{
 assert.equal(mayApplyGroupForward224(start,{...start}),true);
});
test('v224 forwarding from A to different destination B never inserts into A',()=>{
 assert.equal(mayApplyGroupForward224({...start,destinationId:'B'},start),false);
});
test('v224 B to A navigation rejects the former destination response',()=>{
 assert.equal(mayApplyGroupForward224(start,{...start,visibleId:'B'}),false);
});
test('v224 a closed chat has no immediate local forward insertion',()=>{
 assert.equal(mayApplyGroupForward224(start,{...start,chatOpen:false}),false);
 assert.equal(mayApplyGroupForward224({...start,chatOpen:false},start),false);
});
test('v224 A -> closed -> A has a newer media-owner revision',()=>{
 const owner={scope:'A|user|token|open',revision:3};
 const closed=nextGroupSendOwner202(owner,'A|user|token|closed');
 const again=nextGroupSendOwner202(closed,owner.scope);
 assert.equal(mayApplyGroupForward224(start,{...start,chatRevision:again.revision}),false);
});
test('v224 A -> B -> A cannot resurrect prior group timeline',()=>{
 let o={scope:'A|user|token',revision:3};
 o=nextGroupSendOwner202(o,'B|user|token');
 o=nextGroupSendOwner202(o,'A|user|token');
 assert.equal(mayApplyGroupForward224(start,{...start,chatRevision:o.revision}),false);
});
test('v224 permission revocation prevents old Forward from repopulating history',()=>{
 const before={scope:'A',revision:10,lastStarted:1,lastApplied:1,writeBarrier:0};
 const revoked=revokeGroupHistory223(before);
 assert.equal(mayApplyGroupForward224(start,{...start,historyRevision:revoked.revision}),false);
});
test('v224 an old foreground request is inert after new foreground epoch',()=>{
 assert.equal(mayApplyGroupForward224(start,{...start,chatRevision:4}),false);
});
test('v224 same-view history GET revocation is independently checked',()=>{
 assert.equal(mayApplyGroupForward224(start,{...start,historyRevision:11}),false);
});
test('v224 malformed revisions fail closed',()=>{
 for(const bad of [-1,NaN,Infinity,null,undefined,'3',2.5]){
  assert.equal(mayApplyGroupForward224({...start,chatRevision:bad},start),false);
  assert.equal(mayApplyGroupForward224({...start,historyRevision:bad},start),false);
 }
});
test('v224 invalid or missing target does not permit local display',()=>{
 for(const bad of ['',null,undefined,13]){
  assert.equal(mayApplyGroupForward224({...start,destinationId:bad},start),false);
 }
});
test('v224 group Forward keeps one server-side POST and no hidden retry',()=>{
 assert.ok(group.includes('const saved=await api<Message>('));
 assert.equal((
  group.split("`/activities/${encodeURIComponent(target.id)}/messages`,token,'POST',{content}").length-1),1);
 assert.ok(group.includes('mayApplyGroupForward224(forwardStarted224'));
 assert.ok(group.includes('setInboxRefreshTick(value=>value+1)'));
 assert.ok(!group.includes('setTimeout('));
});
test('v224 Forward stamps a write barrier before displaying confirmed message',()=>{
 const check=group.indexOf('if(destinationWindowOpen330()&&mayApplyGroupForward224(forwardStarted224');
 const barrier=group.indexOf('noteHistoryWrite221();',check);
 const update=group.indexOf('setMessages(rows=>',check);
 assert.ok(check>=0&&barrier>check&&update>barrier);
 assert.ok(group.includes('chatRevision:chatMediaOwner211.current.revision'));
 assert.ok(group.includes('historyRevision:historyClock221.current.revision'));
});
test('v224 direct-message Forward API and authenticated eligibility remain intact',()=>{
 assert.ok(group.includes("directInboxRows.some(row=>row.user_id===target.id"));
 assert.ok(group.includes('`/me/direct-messages/${encodeURIComponent(target.id)}`'));
 assert.ok(group.includes("if(!saved?.id||!sessionEpoch.current.isCurrent(session)||userId!==verified)"));
});
test('v224 legacy My Events tests now assert ordered GET and actual session guard',()=>{
 assert.ok(nav.includes('!currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)'));
 assert.ok(resilience.includes('applyHistoryRead221(ticket221,rows)'));
 assert.ok(resilience.includes('activity.id, activity.start_at, activity.end_at, activity.status, userId, token, isForeground'));
});
test('v224 pure helper and App retain valid TypeScript syntax',()=>{
 for(const [name,code,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['groupForwardSurface224.ts',source,ts.ScriptKind.TS],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(x=>
   ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
