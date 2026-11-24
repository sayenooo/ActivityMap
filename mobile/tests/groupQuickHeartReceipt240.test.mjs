import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {quickHeartAcknowledged240,acknowledgeQuickHeart240,clearQuickHeartReceipt240}
 from '../groupQuickHeartReceipt240.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../groupQuickHeartReceipt240.ts');
const blank={revision:-1,ids:[]};
test('v240 acknowledged heart blocks repeated quick gesture after stale GET',()=>{
 const marked=acknowledgeQuickHeart240(blank,0,'msg');
 assert.equal(quickHeartAcknowledged240(marked,0,'msg'),true);
 assert.strictEqual(acknowledgeQuickHeart240(marked,0,'msg'),marked);
});
test('v240 explicit user reaction can clear acknowledged-heart guard',()=>{
 const marked=acknowledgeQuickHeart240(blank,1,'msg');
 assert.equal(quickHeartAcknowledged240(clearQuickHeartReceipt240(marked,1,'msg'),1,'msg'),false);
});
test('v240 unrelated message acknowledgement remains independent',()=>{
 const a=acknowledgeQuickHeart240(blank,2,'a');
 const b=acknowledgeQuickHeart240(a,2,'b');
 assert.equal(quickHeartAcknowledged240(b,2,'a'),true);
 assert.equal(quickHeartAcknowledged240(b,2,'b'),true);
});
test('v240 A B A navigation cannot reuse old acknowledged hearts',()=>{
 const a={scope:'A|user|token|foreground|ACTIVE',revision:2};
 const b=nextGroupSendOwner202(a,'B|user|token|foreground|ACTIVE');
 const newA=nextGroupSendOwner202(b,a.scope);
 const cache=acknowledgeQuickHeart240(blank,a.revision,'x');
 assert.equal(quickHeartAcknowledged240(cache,b.revision,'x'),false);
 assert.equal(quickHeartAcknowledged240(cache,newA.revision,'x'),false);
 assert.equal(currentGroupSend202(a.revision,newA),false);
});
test('v240 new session resets cache only when a new acknowledgement arrives',()=>{
 const first=acknowledgeQuickHeart240(blank,2,'old');
 assert.deepEqual(acknowledgeQuickHeart240(first,3,'new'),{revision:3,ids:['new']});
});
test('v240 stale callback cannot clear current-session acknowledgement',()=>{
 const now=acknowledgeQuickHeart240(blank,5,'current');
 assert.strictEqual(clearQuickHeartReceipt240(now,4,'current'),now);
 assert.strictEqual(clearQuickHeartReceipt240(now,5,'other'),now);
});
test('v240 invalid revisions fail closed',()=>{
 for(const bad of [NaN,Infinity,-Infinity,-1,1.5,null,undefined,'0']){
  assert.strictEqual(acknowledgeQuickHeart240(blank,bad,'x'),blank);
  assert.equal(quickHeartAcknowledged240({revision:0,ids:['x']},bad,'x'),false);
 }
});
test('v240 invalid message IDs fail closed',()=>{
 for(const bad of [null,undefined,'','local-2',{},0,'x'.repeat(129)]){
  assert.strictEqual(acknowledgeQuickHeart240(blank,0,bad),blank);
  assert.equal(quickHeartAcknowledged240({revision:0,ids:['x']},0,bad),false);
 }
});
test('v240 receipts are capped at 100 loaded message IDs',()=>{
 let record=blank;
 for(let n=0;n<120;n++)record=acknowledgeQuickHeart240(record,0,'m'+n);
 assert.equal(record.ids.length,100);
 assert.equal(record.ids[0],'m20');
});
test('v240 both quick gestures use add-only mode',()=>{
 assert.ok(group.includes("if(tap199.heart)void reactToMessage(item.id,'❤️',true)"));
 assert.ok(group.includes("void reactToMessage(item.id,'❤️',true)"));
});
test('v240 explicit emoji chips and menu still use intentional toggle',()=>{
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
 assert.ok(group.includes('onPress={() => void reactToMessage(actionMessage.id, emoji)}'));
});
test('v240 handler rechecks acknowledged receipt before the toggling POST',()=>{
 const handler=group.slice(group.indexOf('async function reactToMessage('),group.indexOf('async function sendMedia('));
 const guard=handler.indexOf('quickHeartAcknowledged240(quickHeartReceipts240.current,');
 const post=handler.indexOf('const success=await onReact(messageId,emoji,quickAdd240);');
 assert.ok(guard>=0&&post>guard);
 assert.ok(handler.includes('reactionOwner218.current.scope!==reactionScope218'));
 assert.ok(handler.includes('groupReactionEnabled206(chat.status,isForeground,authenticatedReact206,'));
});
test('v240 only a confirmed write mutates receipt cache, not a fake count',()=>{
 const handler=group.slice(group.indexOf('async function reactToMessage('),group.indexOf('async function sendMedia('));
 const confirmed=handler.indexOf('if(success){');
 assert.ok(confirmed>=0);
 assert.ok(handler.indexOf('acknowledgeQuickHeart240(',confirmed)>confirmed);
 assert.ok(handler.indexOf('clearQuickHeartReceipt240(',confirmed)>confirmed);
 assert.ok(!handler.includes('setOutbox('));
});
test('v240 module and group screen parse with TypeScript',()=>{
 for(const [name,src,kind] of [
  ['groupQuickHeartReceipt240.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
