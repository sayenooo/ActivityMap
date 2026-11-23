import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {showAcknowledgedHeartSync247 as show} from '../groupHeartSync247.ts';
import {acknowledgeQuickHeart240 as ack,clearQuickHeartReceipt240 as clear}
  from '../groupQuickHeartReceipt240.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../groupHeartSync247.ts');
const blank={revision:-1,ids:[]};
const receipt=ack(blank,2,'msg');
const msg={id:'msg',deleted_at:null,reactions:[]};

test('v247 displays feedback after real heart acknowledgement with stale GET',()=>{
 assert.equal(show(receipt,2,msg,true),true);
});
test('v247 missing reactions from old history still shows acknowledged heart',()=>{
 assert.equal(show(receipt,2,{id:'msg'},true),true);
});
test('v247 loaded own ❤️ replaces sync feedback',()=>{
 assert.equal(show(receipt,2,{...msg,reactions:[{emoji:'❤️',mine:true}]},true),false);
});
test('v247 another device replacing ❤️ with own 🔥 supersedes prior receipt',()=>{
 assert.equal(show(receipt,2,{...msg,reactions:[{emoji:'🔥',mine:true}]},true),false);
});
test('v247 another person heart is not my own confirmation',()=>{
 assert.equal(show(receipt,2,{...msg,reactions:[{emoji:'❤️',mine:false}]},true),true);
});
test('v247 a different group revision cannot reveal old acknowledgement',()=>{
 assert.equal(show(receipt,3,msg,true),false);
});
test('v247 a different message cannot inherit a heart receipt',()=>{
 assert.equal(show(receipt,2,{...msg,id:'other'},true),false);
});
test('v247 manual toggle clearing receipt immediately dismisses sync',()=>{
 assert.equal(show(clear(receipt,2,'msg'),2,msg,true),false);
});
test('v247 offline, background and read-only never show active sync affordance',()=>{
 assert.equal(show(receipt,2,msg,false),false);
});
test('v247 deleted or malformed messages fail closed',()=>{
 assert.equal(show(receipt,2,{...msg,deleted_at:'2026-01-01'},true),false);
 assert.equal(show(receipt,2,{...msg,reactions:{}},true),false);
 assert.equal(show(receipt,2,null,true),false);
});
test('v247 only confirmed successful callbacks update the visible receipt snapshot',()=>{
 const fn=group.slice(group.indexOf('async function reactToMessage('),
   group.indexOf('async function sendMedia('));
 assert.ok(fn.indexOf('if(success){')<fn.indexOf('setHeartReceiptView247(quickHeartReceipts240.current);'));
 assert.ok(fn.indexOf('setHeartReceiptView247(quickHeartReceipts240.current);')<
   fn.indexOf('}else setReactionError203('));
 assert.ok(fn.includes('currentGroupSend202(revision203,reactionOwner218.current)'));
 assert.ok(fn.includes('quickAdd240'));
});
test('v247 pending and failed posts show existing statuses, not false success',()=>{
 assert.ok(group.includes('Updating reaction…'));
 assert.ok(group.includes('Reaction not saved · Dismiss'));
 assert.ok(group.includes('showHeartSync247&&reactionBusyId128!==item.id&&'));
 assert.ok(group.includes('accessibilityLabel="Heart added. Synchronizing reactions"'));
});
test('v247 FlatList receives explicit extraData so an ACK rerenders row',()=>{
 assert.ok(group.includes('const [heartReceiptView247,setHeartReceiptView247]=useState<QuickHeartReceipt240>'));
 assert.ok(group.includes('extraData={heartReceiptView247}'));
});
test('v247 receipt scopes to current group session and actual server item',()=>{
 assert.ok(group.includes('heartReceiptView247,reactionOwner218.current.revision,item,'));
 assert.ok(group.includes("isForeground&&chat.status==='ACTIVE'"));
 assert.ok(helper.includes('quickHeartAcknowledged240(receipts,revision,message.id)'));
});
test('v247 no fabricated reaction count, duplicated POST or delayed fake timer',()=>{
 assert.ok(!helper.includes('count:'));
 assert.ok(!helper.includes('reaction.count'));
 assert.ok(!helper.includes('setTimeout('));
 assert.ok(!helper.includes('onReact('));
 assert.ok(group.includes('reaction.emoji} {reaction.count}'));
 assert.ok(group.includes('const success=await onReact(messageId,emoji,quickAdd240);'));
});
test('v247 standalone helper and main group screen remain TS/TSX-parseable',()=>{
 for(const [name,body,kind] of [
  ['groupHeartSync247.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
