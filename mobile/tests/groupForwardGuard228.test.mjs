import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {mayForwardToCurrentGroup228} from '../groupForwardGuard228.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const helper=read('../groupForwardGuard228.ts');
const details=read('./activityDetails.test.mjs');
const join97=read('./postJoinChat97.test.mjs');
const preview=read('./chatEventPreview99.test.mjs');
const forward=app.slice(app.indexOf('async function sendForwardText('),
 app.indexOf('function openActivityDetails(',app.indexOf('async function sendForwardText(')));

test('v228 current ACTIVE group can be forwarded to',()=>{
 assert.equal(mayForwardToCurrentGroup228('A','A','ACTIVE'),true);
});
test('v228 currently READ_ONLY group cannot be forwarded to',()=>{
 assert.equal(mayForwardToCurrentGroup228('A','A','READ_ONLY'),false);
});
test('v228 unverified currently selected group cannot receive a Forward',()=>{
 assert.equal(mayForwardToCurrentGroup228('A','A',null),false);
});
test('v228 other group is delegated to server authentication',()=>{
 assert.equal(mayForwardToCurrentGroup228('B','A','READ_ONLY'),true);
 assert.equal(mayForwardToCurrentGroup228('B','A',null),true);
});
test('v228 no selected activity delegates the destination to the backend',()=>{
 assert.equal(mayForwardToCurrentGroup228('B',null,null),true);
});
test('v228 malformed or spoofed current status cannot authorize same-group Send',()=>{
 for(const invalid of ['',null,undefined,'active','ACTIVE ','READ_ONLY ',false]){
  assert.equal(mayForwardToCurrentGroup228('A','A',invalid),false);
 }
});
test('v228 explicit READ_ONLY protection occurs before a Forward POST',()=>{
 const guard=forward.indexOf('mayForwardToCurrentGroup228(target.id,');
 assert.ok(forward.includes("visible231?.kind==='explore'?visible231.id:null,verifiedChat229?.status??null"));
 const post=forward.indexOf('const saved=await api<Message>(');
 assert.ok(guard>=0&&post>guard);
 assert.ok(forward.includes("throw Error('This group is read-only until access is verified.')"));
});
test('v228 never changes the separate private-chat Forward path',()=>{
 assert.ok(forward.includes('directInboxRows.some(row=>row.user_id===target.id'));
 assert.ok(forward.includes('`/me/direct-messages/${encodeURIComponent(target.id)}`'));
 assert.ok(forward.includes('setDirectInboxRefreshTick(value=>value+1)'));
});
test('v228 existing group Forward still dispatches exactly one POST',()=>{
 assert.equal((
  forward.split("`/activities/${encodeURIComponent(target.id)}/messages`,token,'POST',{content}").length-1),1);
 assert.ok(forward.includes('mayApplyGroupForward224(forwardStarted224'));
 assert.ok(forward.includes('noteHistoryWrite221();'));
});
test('v228 three pre-v227 navigation tests expect the authorized open helper',()=>{
 for(const src of [details,join97,preview]){
  assert.ok(src.includes('onOpenChat={openExploreChat227}'));
  assert.ok(!src.includes('onOpenChat={() => setChatOpen(true)}'));
 }
});
test('v228 every open-chat entry still rechecks access before allowing Send',()=>{
 assert.ok(app.includes('function openExploreChat227()'));
 assert.ok(app.includes('setChat(previous=>pauseGroupChatUntilVerified227(previous))'));
 assert.ok(app.includes('onOpenChat={openExploreChat227}'));
 assert.ok(app.includes('chatOpen, isForeground, chatRetryTick242]);'));
});
test('v228 pure helper cannot send or store data',()=>{
 for(const invalid of ['fetch(','api(','request(','AsyncStorage','SecureStore','setTimeout(']){
  assert.ok(!helper.includes(invalid),invalid);
 }
});
test('v228 TypeScript and App TSX both parse without syntax diagnostics',()=>{
 for(const [path,src,kind] of [
  ['groupForwardGuard228.ts',helper,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});

test('v330.8 Forward rechecks scheduled expiry after awaited access preflight and before history ACK',()=>{
 const begin=forward.indexOf('await Promise.all([');
 const gate=forward.indexOf('if(!destinationWindowOpen330())');
 const post=forward.indexOf('const saved=await api<Message>(',gate);
 const ack=forward.indexOf('if(destinationWindowOpen330()&&mayApplyGroupForward224(',post);
 assert.ok(begin>=0&&gate>begin&&post>gate&&ack>post);
 const check=forward.slice(forward.indexOf('const destinationWindowOpen330='),gate);
 assert.ok(check.includes('row.activity.id===target.id'));
 assert.ok(check.includes('forwardGroupWritable233(row.activity,Date.now())'));
});
