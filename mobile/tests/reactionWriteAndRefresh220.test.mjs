import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {reactionWriteAndRefresh220} from '../reactionWriteAndRefresh220.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../reactionWriteAndRefresh220.ts');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const appReaction=app.slice(app.indexOf('async function reactChatMessage('),
 app.indexOf('async function sendForwardText(',app.indexOf('async function reactChatMessage(')));
const joinedReaction=joined.slice(joined.indexOf('async function react(messageId: string, emoji: string, quickAdd245=false)'),
 joined.indexOf('const verifiedChat118 ='));

test('v220 a confirmed reaction is successful even if history refresh fails',async()=>{
 let writes=0,reads=0,applied=0;
 const saved=await reactionWriteAndRefresh220(async()=>{writes++;},
  async()=>{reads++;throw Error('offline');},()=>{applied++;},()=>true);
 assert.equal(saved,true);
 assert.deepEqual([writes,reads,applied],[1,1,0]);
});
test('v220 an acknowledged toggle is not retried after refresh failure',async()=>{
 let writes=0;
 for(const failure of ['timeout','502','offline']){
  const saved=await reactionWriteAndRefresh220(async()=>{writes++;},
   async()=>{throw Error(failure);},()=>assert.fail('stale rows'),()=>true);
  assert.equal(saved,true);
 }
 assert.equal(writes,3,'one POST per deliberate reaction, never a hidden retry');
});
test('v220 confirmed refresh applies authorized server rows once',async()=>{
 const rows=[{id:'m1',reactions:[{emoji:'❤️',count:1}]}];
 let writes=0,applied;
 const saved=await reactionWriteAndRefresh220(async()=>{writes++;},
  async()=>rows,value=>{applied=value;},()=>true);
 assert.equal(saved,true);assert.equal(writes,1);assert.strictEqual(applied,rows);
});
test('v220 a rejected POST propagates and never attempts history GET',async()=>{
 let reads=0;
 await assert.rejects(reactionWriteAndRefresh220(async()=>{throw Error('write offline');},
  async()=>{reads++;return [];},()=>{},()=>true),/write offline/);
 assert.equal(reads,0);
});
test('v220 a synchronously throwing write still rejects, without refresh',async()=>{
 let reads=0;
 await assert.rejects(reactionWriteAndRefresh220(()=>{throw Error('denied');},
  async()=>{reads++;return [];},()=>{},()=>true),/denied/);
 assert.equal(reads,0);
});
test('v220 POST starts before returning a Promise, not on a later tick',async()=>{
 let count=0;
 const promise=reactionWriteAndRefresh220(()=>{count++;return Promise.resolve();},
  async()=>[],()=>{},()=>true);
 assert.equal(count,1);assert.equal(await promise,true);
});
test('v220 leaving the group after POST prevents a private GET',async()=>{
 let current=true,reads=0;
 const saved=await reactionWriteAndRefresh220(async()=>{current=false;},
  async()=>{reads++;return ['private'];},()=>{},()=>current);
 assert.equal(saved,false);assert.equal(reads,0);
});
test('v220 leaving while GET is pending cannot apply former group rows',async()=>{
 let current=true,resolveRead,applied=0;
 const request=reactionWriteAndRefresh220(async()=>{},
  ()=>new Promise(resolve=>{resolveRead=resolve;}),
  ()=>{applied++;},()=>current);
 await Promise.resolve();current=false;resolveRead([{id:'old-private'}]);
 assert.equal(await request,false);assert.equal(applied,0);
});
test('v220 A -> B -> A never resurrects a former reaction refresh',async()=>{
 const a={scope:'A|user|token',revision:0};
 let owner=a,resolveWrite,reads=0;
 const request=reactionWriteAndRefresh220(
  ()=>new Promise(resolve=>{resolveWrite=resolve;}),
  async()=>{reads++;return [];},()=>assert.fail('must not apply'),
  ()=>currentGroupSend202(a.revision,owner));
 owner=nextGroupSendOwner202(owner,'B|user|token');
 owner=nextGroupSendOwner202(owner,a.scope);
 resolveWrite();
 assert.equal(await request,false);assert.equal(reads,0);
});
test('v220 throwing apply callback never marks a confirmed POST as failed',async()=>{
 const saved=await reactionWriteAndRefresh220(async()=>{},async()=>[1],
  ()=>{throw Error('render update');},()=>true);
 assert.equal(saved,true);
});
test('v220 main ActivityMap path uses one acknowledged-write helper',()=>{
 assert.ok(appReaction.includes('saved = await reactionWriteAndRefresh220('));
 assert.ok(appReaction.includes("return api<Message[]>(`/activities/${eventId}/messages`, token)"));
 assert.ok(appReaction.includes('selectedEventId.current===eventId&&isForeground&&'));
 assert.ok(appReaction.includes('historyClock221.current.revision===historyRevision221'));
 assert.ok(appReaction.includes('if(stillCurrent())noteHistoryWrite221();'));
 assert.equal((appReaction.match(/messages\/reactions/g)||[]).length,1);
});
test('v220 My Events path uses the same acknowledged-write semantics',()=>{
 assert.ok(joinedReaction.includes('return await reactionWriteAndRefresh220('));
 assert.ok(joinedReaction.includes('applyHistoryRead221(snapshot.ticket,snapshot.rows)'));
 assert.ok(joinedReaction.includes('currentGroupSend202(startedRevision204,currentOwner204.current)'));
 assert.ok(joinedReaction.includes('historyClock221.current.revision===historyRevision221&&isForeground'));
 assert.ok(joinedReaction.includes("Reaction could not be saved. Please retry."));
});
test('v220 group UI continues to lock rapid taps, pending state and stale group menus',()=>{
 assert.ok(group.includes('reactionLock128.current={revision:revision203,messageId};'));
 assert.ok(group.includes('groupReactionLocked218(reactionLock128.current,reactionOwner218.current.revision)'));
 assert.ok(group.includes('const actionMessageSnapshot281=visibleGroupMenu218('));
 assert.ok(group.includes('const replyTo=visibleGroupReply217('));
});
test('v220 never retries or sends a second toggle without user intent',()=>{
 for(const bad of ['setTimeout(','setInterval(','fetch(','api(','AsyncStorage','SecureStore'])
  assert.ok(!helper.includes(bad),bad);
 assert.equal(helper.split('await write();').length-1,1);
 assert.equal(helper.split('await refresh();').length-1,1);
});
test('v220 main, My Events and helper all parse as valid TypeScript',()=>{
 for(const [name,body,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
  ['reactionWriteAndRefresh220.ts',helper,ts.ScriptKind.TS],
 ]){
  const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
