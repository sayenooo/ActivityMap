import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {replyJump127,replyPlans143} from '../replyNavigation127.ts';
import {groupMessageChrome136} from '../groupMessageChrome136.ts';
import {directMessageChrome132} from '../directMessageChrome132.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../replyNavigation127.ts');
const groupHelper=read('../groupMessageChrome136.ts');
const dmHelper=read('../directMessageChrome132.ts');
const groupScreen=read('../ChatScreen.tsx');
const dmScreen=read('../DirectChatPanel.tsx');
const stamp='2026-11-21T12:00:00Z';
const row=(id,reply_to_id=null,extra={})=>({id,reply_to_id,sent_at:stamp,
  sender_id:'user',content:'hello',...extra});
const legacy=(rows)=>rows.map(item=>item?.reply_to_id?replyJump127(rows,item.id):null);

test('v143 empty thread produces zero cached reply plans',()=>{
 assert.deepEqual(replyPlans143([]),[]);
});
test('v143 malformed non-array history fails closed',()=>{
 for(const bad of [null,undefined,'hello',0,{},false])
  assert.deepEqual(replyPlans143(bad),[]);
});
test('v143 one ordinary non-reply message has no plan',()=>{
 assert.deepEqual(replyPlans143([row('a')]),[null]);
});
test('v143 simple confirmed reply resolves the original index',()=>{
 const rows=[row('a'),row('b','a')];
 assert.deepEqual(replyPlans143(rows),[null,{sourceId:'b',targetId:'a',targetIndex:0}]);
});
test('v143 a three-message reply chain preserves every original index',()=>{
 const rows=[row('a'),row('b','a'),row('c','b')];
 assert.deepEqual(replyPlans143(rows),[null,
  {sourceId:'b',targetId:'a',targetIndex:0},
  {sourceId:'c',targetId:'b',targetIndex:1}]);
});
test('v143 two replies to one original share the same verified target',()=>{
 const rows=[row('a'),row('b','a'),row('c','a')];
 assert.equal(replyPlans143(rows)[1]?.targetIndex,0);
 assert.equal(replyPlans143(rows)[2]?.targetIndex,0);
});
test('v143 missing original cannot produce a navigable link',()=>{
 assert.deepEqual(replyPlans143([row('b','not-loaded')]),[null]);
});
test('v143 deleted original is never a link target',()=>{
 assert.deepEqual(replyPlans143([row('a',null,{deleted_at:'now'}),row('b','a')]),[null,null]);
});
test('v143 deleted reply source cannot navigate to a valid original',()=>{
 assert.deepEqual(replyPlans143([row('a'),row('b','a',{deleted_at:'now'})]),[null,null]);
});
test('v143 self-referential reply is discarded',()=>{
 assert.deepEqual(replyPlans143([row('a','a')]),[null]);
});
test('v143 local optimistic source is not a verified reply',()=>{
 assert.deepEqual(replyPlans143([row('a'),row('local-outbox','a')]),[null,null]);
});
test('v143 local optimistic target is not a verified original',()=>{
 assert.deepEqual(replyPlans143([row('local-first'),row('b','local-first')]),[null,null]);
});
test('v143 malformed original ID cannot be a valid target',()=>{
 for(const id of ['',null,undefined,12,{},[], 'x'.repeat(129)]){
  assert.equal(replyPlans143([row('a'),row('b',id)])[1],null);
 }
});
test('v143 malformed current source IDs cannot create links',()=>{
 for(const id of ['',null,undefined,123,{},'local-1','x'.repeat(129)]){
  assert.equal(replyPlans143([row('a'),row(id,'a')])[1],null);
 }
});
test('v143 maximum accepted 200-row snapshot keeps true target positions',()=>{
 const rows=Array.from({length:200},(_,i)=>row('id'+i,i===199?'id0':null));
 const plans=replyPlans143(rows);
 assert.equal(plans.length,200);
 assert.deepEqual(plans.at(-1),{sourceId:'id199',targetId:'id0',targetIndex:0});
});
test('v143 201-row snapshot cannot bypass the old v127 history boundary',()=>{
 const rows=Array.from({length:201},(_,i)=>row('id'+i,i===200?'id0':null));
 assert.deepEqual(replyPlans143(rows),[]);
});
test('v143 several thousand rows remain non-navigable like the old helper',()=>{
 const rows=Array.from({length:1400},(_,i)=>row('id'+i,'id0'));
 assert.deepEqual(replyPlans143(rows),[]);
});
test('v143 duplicate targets select first undeleted target, same as v127',()=>{
 const rows=[row('a',null,{deleted_at:'now'}),row('a'),row('b','a')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
 assert.equal(replyPlans143(rows)[2].targetIndex,1);
});
test('v143 duplicate source uses first matching source even if later differs',()=>{
 const rows=[row('a'),row('b','a'),row('b','missing')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
 assert.equal(replyPlans143(rows)[2].targetId,'a');
});
test('v143 a duplicate row without reply never advertises its first sibling link',()=>{
 const rows=[row('a'),row('b','a'),row('b')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
 assert.equal(replyPlans143(rows)[2],null);
});
test('v143 duplicate source with deleted first occurrence stays blocked',()=>{
 const rows=[row('a'),row('b','a',{deleted_at:'now'}),row('b','a')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
});
test('v143 a missing or invalid message row never crashes the index',()=>{
 const rows=[row('a'),null,undefined,{},row('b','a')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
});
test('v143 safe first-undeleted index handles many duplicate target rows',()=>{
 const rows=[row('a',null,{deleted_at:'now'}),row('a',null,{deleted_at:'now'}),
  row('a'),row('b','a')];
 assert.deepEqual(replyPlans143(rows),legacy(rows));
});
test('v143 all 200 rows with replies exactly match v127 per-message lookup',()=>{
 const rows=Array.from({length:200},(_,i)=>row('id'+i,i===0?null:'id'+(i-1)));
 assert.deepEqual(replyPlans143(rows),legacy(rows));
});
test('v143 deterministic malformed histories match old per-row semantics',()=>{
 const types=['a','b','c','d','local-unsent','',null,42];
 const targets=[null,'a','b','c','d','local-unsent','missing','x'.repeat(130),5];
 for(let trial=0;trial<35;trial++){
  const rows=Array.from({length:1+trial*5},(_,i)=>{
   const id=types[(i*7+trial*3)%types.length];
   const reply=targets[(i*11+trial*5)%targets.length];
   return row(id,reply,(i+trial)%11===0?{deleted_at:'now'}:{});
  });
  assert.deepEqual(replyPlans143(rows),legacy(rows),'trial '+trial);
 }
});
test('v143 group chrome retains date labels and replies with cached plans',()=>{
 const rows=[row('a'),row('b','a')];
 const chrome=groupMessageChrome136(rows);
 assert.equal(chrome[0].day,chrome[1].day);
 assert.deepEqual(chrome.map(item=>item.replyPlan),replyPlans143(rows));
});
test('v143 private chrome keeps the original reply plans and sender display data',()=>{
 const rows=[row('a'),row('b','a')];
 const chrome=directMessageChrome132(rows,Date.parse(stamp));
 assert.equal(chrome[0].timeLabel,chrome[1].timeLabel);
 assert.deepEqual(chrome.map(item=>item.replyPlan),replyPlans143(rows));
});
test('v143 group with more than 200 rows keeps day separators but not reply navigation',()=>{
 const rows=Array.from({length:205},(_,i)=>row('id'+i,'id0'));
 const chrome=groupMessageChrome136(rows);
 assert.equal(chrome.length,205);
 assert.ok(chrome.every(item=>item.replyPlan===null));
 assert.equal(chrome[0].day,chrome[204].day);
});
test('v143 cached plans never mutate original loaded messages',()=>{
 const rows=[row('a'),row('b','a'),row('c','a')];
 const before=JSON.stringify(rows);
 const plans=replyPlans143(rows);
 assert.equal(JSON.stringify(rows),before);
 assert.notEqual(plans,rows);
});
test('v143 group and private chrome each build only one indexed snapshot',()=>{
 assert.ok(groupHelper.includes('const replyPlans=replyPlans143(messages);'));
 assert.ok(dmHelper.includes('const replyPlans=replyPlans143(messages);'));
 assert.ok(groupHelper.includes('replyPlan:replyPlans[index]??null,'));
 assert.ok(dmHelper.includes('replyPlan:replyPlans[index]??null,'));
 assert.ok(!groupHelper.includes('replyJump127(messages,message.id)'));
 assert.ok(!dmHelper.includes('replyJump127(messages,message.id)'));
});
test('v143 indexing scans messages linearly rather than per-reply source scans',()=>{
 assert.ok(helper.includes('const firstSource=new Map<string,ReplyRow127>();'));
 assert.ok(helper.includes('const firstVisibleIndex=new Map<string,number>();'));
 assert.ok(helper.includes('for(let i=0;i<rows.length;i++){'));
 assert.ok(helper.includes('return rows.map(row=>{'));
 assert.ok(!helper.slice(helper.indexOf('export function replyPlans143(')).includes('rows.find('));
 assert.ok(!helper.slice(helper.indexOf('export function replyPlans143(')).includes('rows.findIndex('));
});
test('v143 original authenticated taps and v127 return routing remain unchanged',()=>{
 assert.ok(groupScreen.includes('jumpToReply127(item.id);'));
 assert.ok(groupScreen.includes('replyReturnIndex127(visibleMessages,activeReplyLink127)'));
 assert.ok(dmScreen.includes('jumpToPrivateReply127(message.id);'));
 assert.ok(dmScreen.includes('replyReturnIndex127(messages,activeReplyLink127)'));
 assert.ok(helper.includes('export function replyJump127('));
 assert.ok(helper.includes('export function replyReturnIndex127('));
});
test('v143 date navigation continues using only already loaded history',()=>{
 assert.ok(groupScreen.includes('loadedDayChoices141(visibleMessages,groupChrome136)'));
 assert.ok(dmScreen.includes('loadedDayChoices141(messages,messageChrome132)'));
 assert.ok(groupScreen.includes('scrollToReplyRow127(dayId);'));
 assert.ok(dmScreen.includes('scrollToPrivateReply127(dayId);'));
});
test('v143 original group/DM chrome are still useMemo keyed only by message snapshots',()=>{
 assert.ok(groupScreen.includes('const groupChrome136=useMemo(()=>groupMessageChrome136(visibleMessages),[visibleMessages]);'));
 assert.ok(dmScreen.includes('const messageChrome132=useMemo(()=>{'));
 assert.ok(dmScreen.includes('sameDirectChromeKeys154(previous.keys,chromeKeys154)'));
});
test('v143 indexing has no new endpoints, storage, reactions or send side effects',()=>{
 const own=helper.slice(helper.indexOf('export function replyPlans143('));
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage',
  'setMessages(', 'setTimeout(', 'setInterval(', 'onSend(', 'onReact('])
  assert.ok(!own.includes(forbidden),forbidden);
});
test('v143 helper, two chromes and screens are valid TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['replyNavigation127.ts',helper,ts.ScriptKind.TS],
  ['groupMessageChrome136.ts',groupHelper,ts.ScriptKind.TS],
  ['directMessageChrome132.ts',dmHelper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',groupScreen,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',dmScreen,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
