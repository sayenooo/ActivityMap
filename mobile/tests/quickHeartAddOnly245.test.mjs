import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {verifiedQuickHeartAck245,verifiedGroupReactionAck241}
 from '../groupReactionAck241.ts';
import {groupQuickHeartAllowed203} from '../groupQuickHeart203.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const backend=read('../../backend/app/main.py');
const schema=read('../../backend/app/schemas.py');
const sql=read('../../database/updates/20261123_group_quick_heart_add_only.sql');
const oldSql=read('../../database/updates/20261117_message_reactions.sql');
const id='11111111-1111-4111-8111-111111111111';
test('v245 positive heart ACK confirms add-only result',()=>{
 assert.equal(verifiedQuickHeartAck245({message_id:id,emoji:'❤️'},id),true);
});
test('v245 nullable toggle result can never falsely acknowledge quick addition',()=>{
 assert.equal(verifiedGroupReactionAck241({message_id:id,emoji:null},id,'❤️'),true);
 assert.equal(verifiedQuickHeartAck245({message_id:id,emoji:null},id),false);
});
test('v245 mismatched emoji and message cannot confirm an add',()=>{
 assert.equal(verifiedQuickHeartAck245({message_id:id,emoji:'👍'},id),false);
 assert.equal(verifiedQuickHeartAck245({message_id:'another',emoji:'❤️'},id),false);
});
test('v245 invalid response and local optimistic ID fail closed',()=>{
 for(const v of [null,undefined,[],{},false,'ok'])
  assert.equal(verifiedQuickHeartAck245(v,id),false);
 assert.equal(verifiedQuickHeartAck245({message_id:'local-1',emoji:'❤️'},'local-1'),false);
});
test('v245 an already loaded own ❤️ is not sent again',()=>{
 assert.equal(groupQuickHeartAllowed203({
  id,deleted_at:null,reactions:[{emoji:'❤️',mine:true}]
 },false),false);
});
test('v245 a different selected emoji may be upgraded to ❤️',()=>{
 assert.equal(groupQuickHeartAllowed203({
  id,deleted_at:null,reactions:[{emoji:'😂',mine:true}]
 },false),true);
});
test('v245 gestures pass quickAdd flag but manual emoji chip remains a toggle',()=>{
 assert.ok(group.includes('const success=await onReact(messageId,emoji,quickAdd240);'));
 assert.ok(group.includes("if(tap199.heart)void reactToMessage(item.id,'❤️',true)"));
 assert.ok(group.includes("void reactToMessage(item.id,'❤️',true)"));
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
});
test('v245 both entrypoints use the additive endpoint only for quick gestures',()=>{
 for(const source of [app,joined]){
  assert.ok(source.includes("quickAdd245?'/quick-heart':''"));
  assert.ok(source.includes('quickAdd245?{message_id:messageId}:{message_id:messageId,emoji}'));
  assert.ok(source.includes('quickAdd245&&!verifiedQuickHeartAck245(result,messageId)'));
  assert.ok(source.includes("if(quickAdd245&&emoji!=='❤️')return false;"));
 }
});
test('v245 quick path is isolated from deliberate toggle endpoint',()=>{
 assert.ok(backend.includes("rpc('toggle_message_reaction'"));
 assert.ok(backend.includes("rpc('ensure_message_heart'"));
 assert.ok(oldSql.includes('v_result:=null;'));
 assert.ok(!sql.includes('delete from public.message_reactions'));
});
test('v245 DB validates identity, membership and same chat before writing',()=>{
 for(const x of ['auth.uid() is null','private.chat_readable(p_activity_id)',
  'c.activity_id=p_activity_id and m.deleted_at is null','if v_chat_id is null then'])
  assert.ok(sql.includes(x),x);
});
test('v245 shares the existing RPC advisory lock for concurrent devices',()=>{
 assert.ok(sql.includes('pg_advisory_xact_lock(hashtext(auth.uid()::text),hashtext(p_message_id::text))'));
 assert.ok(oldSql.includes('pg_advisory_xact_lock(hashtext(auth.uid()::text), hashtext(p_message_id::text))'));
});
test('v245 upsert is idempotent and returns positive heart regardless of duplicates',()=>{
 assert.ok(sql.includes("values(p_message_id,auth.uid(),'❤️')"));
 assert.ok(sql.includes('where public.message_reactions.emoji is distinct from excluded.emoji'));
 assert.ok(sql.includes("return jsonb_build_object('message_id',p_message_id,'emoji','❤️');"));
});
test('v245 execute privilege is explicitly limited to authenticated users',()=>{
 assert.ok(sql.includes('revoke all on function public.ensure_message_heart(uuid,uuid) from public,anon,authenticated;'));
 assert.ok(sql.includes('grant execute on function public.ensure_message_heart(uuid,uuid) to authenticated;'));
});
test('v245 backend checks returned message and exact heart before confirming',()=>{
 assert.ok(schema.includes('class QuickHeartInput(Request):'));
 assert.ok(backend.includes('payload: QuickHeartInput'));
 assert.ok(backend.includes("result.get('emoji') != '❤️'"));
 assert.ok(backend.includes("raise HTTPException(503, 'Quick heart was not confirmed')"));
});
test('v245 no new client DB access and TSX sources parse',()=>{
 for(const [name,src,kind] of [
  ['groupReactionAck241.ts',read('../groupReactionAck241.ts'),ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
