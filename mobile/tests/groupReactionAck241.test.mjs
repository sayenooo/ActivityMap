import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {verifiedGroupReactionAck241 as ack} from '../groupReactionAck241.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupReactionAck241.ts');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const backend=read('../../backend/app/main.py');
const sql=read('../../database/updates/20261117_message_reactions.sql');
const id='12345678-1234-4321-8123-123456789012';
const other='ffffffff-ffff-4fff-8fff-ffffffffffff';

test('v241 exact message and requested emoji confirm an add',()=>{
 assert.equal(ack({message_id:id,emoji:'❤️'},id,'❤️'),true);
});
test('v241 server null means a deliberately removed same-emoji reaction',()=>{
 assert.equal(ack({message_id:id,emoji:null},id,'❤️'),true);
});
test('v241 emoji replacement returns the newly requested emoji',()=>{
 assert.equal(ack({message_id:id,emoji:'👍'},id,'👍'),true);
});
test('v241 an unrelated message id cannot acknowledge this reaction',()=>{
 assert.equal(ack({message_id:other,emoji:'❤️'},id,'❤️'),false);
});
test('v241 unexpected emoji is not a successful acknowledgement',()=>{
 assert.equal(ack({message_id:id,emoji:'😂'},id,'❤️'),false);
});
test('v241 malformed, missing or no-body responses fail closed',()=>{
 for(const v of [null,undefined,false,0,'saved',{},[],{message_id:id},{emoji:'❤️'}])
  assert.equal(ack(v,id,'❤️'),false);
});
test('v241 pending/invalid message IDs cannot confirm a write',()=>{
 for(const v of ['','local-123','x'.repeat(129),0,null,{}])
  assert.equal(ack({message_id:v,emoji:'❤️'},v,'❤️'),false);
});
test('v241 unsupported emoji values cannot be confirmed',()=>{
 for(const value of ['','💩','✅',null,{},42])
  assert.equal(ack({message_id:id,emoji:value},id,value),false);
});
test('v241 malformed non-null result emoji cannot confirm a write',()=>{
 for(const value of [false,0,{},[],undefined])
  assert.equal(ack({message_id:id,emoji:value},id,'❤️'),false);
});
test('v241 validator never manufactures a reaction count',()=>{
 assert.equal(ack({message_id:id,emoji:'❤️',count:9999},id,'❤️'),true);
 assert.ok(!helper.includes('count='));
});
test('v241 Explore verifies the POST before write barrier or history refresh',()=>{
 const block=app.slice(app.indexOf('async function reactChatMessage('),
  app.indexOf('async function sendForwardText('));
 const check=block.indexOf('if(!verifiedGroupReactionAck241(result,messageId,emoji)||');
 const barrier=block.indexOf('if(stillCurrent())noteHistoryWrite221();');
 assert.ok(check>=0&&barrier>check);
 assert.ok(block.includes('saved = await reactionWriteAndRefresh220('));
 assert.ok(block.includes('selectedEventId.current===eventId&&isForeground'));
});
test('v241 My Events also verifies the actual server POST result',()=>{
 const block=joined.slice(joined.indexOf('async function react(messageId: string, emoji: string, quickAdd245=false)'),
  joined.indexOf('const verifiedChat118 ='));
 const check=block.indexOf('if(!verifiedGroupReactionAck241(result,messageId,emoji)||');
 const barrier=block.indexOf('if(stillCurrent())noteHistoryWrite221();');
 assert.ok(check>=0&&barrier>check);
 assert.ok(block.includes('return await reactionWriteAndRefresh220('));
 assert.ok(block.includes('currentGroupSend202(startedRevision204,currentOwner204.current)'));
});
test('v241 matches real backend RPC schema, including null for removal',()=>{
 assert.ok(backend.includes("rpc('toggle_message_reaction'"));
 assert.ok(sql.includes("jsonb_build_object('message_id',p_message_id,'emoji',v_result)"));
 assert.ok(sql.includes('v_result:=null;'));
 assert.ok(sql.includes('v_result:=p_emoji;'));
});
test('v241 invalid results do not continue to the history GET or count as success',async()=>{
 const {reactionWriteAndRefresh220}=await import('../reactionWriteAndRefresh220.ts');
 let reads=0;
 await assert.rejects(reactionWriteAndRefresh220(async()=>{
   const result={message_id:other,emoji:'❤️'};
   if(!ack(result,id,'❤️'))throw Error('Reaction was not confirmed by the server.');
   return result;
 },async()=>{reads++;return [];},()=>{},()=>true),/not confirmed/);
 assert.equal(reads,0);
});
test('v241 code remains pure and both screens parse as TS/TSX',()=>{
 for(const invalid of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage','setTimeout('])
  assert.ok(!helper.includes(invalid),invalid);
 for(const [name,body,kind] of [
  ['groupReactionAck241.ts',helper,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
