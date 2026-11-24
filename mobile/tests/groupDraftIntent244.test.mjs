import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupDraftIntentCurrent244} from '../groupDraftIntent244.ts';
import {groupRecoverableDraft243} from '../groupDraftEscrow243.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
import {shouldClearConfirmedDraft130} from '../messageComposer130.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const helper=read('../groupDraftIntent244.ts');
const escrow=read('../groupDraftEscrow243.ts');

test('v244 an unchanged original draft can be cleared after confirmed POST',()=>{
 assert.equal(groupDraftIntentCurrent244(0,0),true);
 assert.equal(shouldClearConfirmedDraft130('hello','hello'),true);
});
test('v244 retyping the same message is a new intent; old POST cannot clear',()=>{
 const first=0,second=first+1;
 assert.equal(shouldClearConfirmedDraft130('hello','hello'),true);
 assert.equal(groupDraftIntentCurrent244(first,second),false);
 assert.equal(groupDraftIntentCurrent244(second,second),true);
});
test('v244 later older ACK cannot erase newer identical draft B',()=>{
 const A={epoch:3,raw:'same'};
 const B={epoch:4,raw:'same'};
 assert.equal(groupDraftIntentCurrent244(A.epoch,B.epoch),false);
 assert.equal(groupDraftIntentCurrent244(B.epoch,B.epoch),true);
});
test('v244 same contents with different Reply targets still require new intent',()=>{
 const A={raw:'yes',target:'m1',epoch:2};
 const B={raw:'yes',target:'m2',epoch:3};
 assert.equal(shouldClearConfirmedDraft130(A.raw,B.raw),true);
 assert.equal(groupDraftIntentCurrent244(A.epoch,B.epoch),false);
});
test('v244 newer draft remains after an old success with different text',()=>{
 assert.equal(shouldClearConfirmedDraft130('first','second'),false);
 assert.equal(groupDraftIntentCurrent244(1,2),false);
});
test('v244 failed older A with same text cannot steal pending B draft',()=>{
 assert.equal(groupRecoverableDraft243('same','same','same',false),'same');
 assert.equal(groupRecoverableDraft243('same','same','same',true),'');
});
test('v244 older failed Reply with surrounding whitespace also cannot replace B',()=>{
 assert.equal(groupRecoverableDraft243('  same  ','  same  ','same',false),'  same  ');
 assert.equal(groupRecoverableDraft243('  same  ','  same  ','same',true),'');
});
test('v244 intentional retyping of same value can proceed after submit guard reset',()=>{
 const block=chat.slice(chat.indexOf('function changeGroupDraft243('),chat.indexOf('useEffect(() => {',chat.indexOf('function changeGroupDraft243(')));
 assert.ok(block.includes('draftIntentEpoch244.current+=1;'));
 assert.ok(block.includes('submitGuard.current=null;'));
});
test('v244 each optimistic bubble captures its exact attempt revision',()=>{
 assert.ok(chat.includes('const submittedDraftEpoch244=draftIntentEpoch244.current;'));
 assert.ok(chat.includes('draftIntentEpoch244:submittedDraftEpoch244,'));
 assert.ok(chat.includes('draftIntentEpoch244?: number;'));
});
test('v244 sending B does not allow late A acknowledgement to clear its mask',()=>{
 const send=chat.slice(chat.indexOf('function sendSelectedReply()'),chat.indexOf('async function reactToMessage('));
 assert.ok(send.includes('groupDraftIntentCurrent244(submittedDraftEpoch244,draftIntentEpoch244.current)'));
 assert.ok(send.includes('hiddenDraftIntentEpoch244.current===submittedDraftEpoch244&&'));
 assert.ok(send.includes('current===submittedDraft243?null:current'));
});
test('v244 existing onSend and post errors never automatically resend',()=>{
 const send=chat.slice(chat.indexOf('function sendSelectedReply()'),chat.indexOf('async function reactToMessage('));
 assert.equal((send.match(/dispatchGroupSend204\(/g)||[]).length,1);
 assert.ok(send.includes('delivery: \'failed\' as const'));
 assert.ok(!send.includes('setTimeout('));
});
test('v244 switching A B A invalidates old send owner and attempt',()=>{
 const a={scope:'A|account|token',revision:0};
 const b=nextGroupSendOwner202(a,'B|account|token');
 const again=nextGroupSendOwner202(b,a.scope);
 assert.equal(currentGroupSend202(a.revision,again),false);
 assert.equal(groupDraftIntentCurrent244(0,2),false);
});
test('v244 old unmounted group cannot alter a later mounted draft',()=>{
 assert.ok(chat.includes('useEffect(()=>()=>{sendOwner202.current={'));
 assert.ok(chat.includes('revision:sendOwner202.current.revision+1,'));
 assert.ok(chat.includes('if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;'));
});
test('v244 Restore intentionally advances draft version and clears hidden attempt',()=>{
 assert.ok(chat.includes('draftIntentEpoch244.current+=1;'));
 assert.ok(chat.includes('hiddenDraftIntentEpoch244.current=null;'));
 assert.ok(chat.includes('onDraftChange(item.content)'));
 assert.ok(chat.includes('setReplyTo(currentTarget238)'));
});
test('v244 every failed bubble checks the attempt instead of only text',()=>{
 assert.ok(chat.includes('item.draftIntentEpoch244===hiddenDraftIntentEpoch244.current'));
 assert.equal((chat.match(/item.draftIntentEpoch244===hiddenDraftIntentEpoch244.current/g)||[]).length,2);
});
test('v244 invalid epochs cannot clear anyone’s draft',()=>{
 for(const bad of [-1,0.2,Infinity,NaN,null,undefined,'1',[],{}]){
  assert.equal(groupDraftIntentCurrent244(bad,1),false);
  assert.equal(groupDraftIntentCurrent244(1,bad),false);
 }
});
test('v244 helpers and full group source retain TypeScript syntax',()=>{
 for(const [name,textValue,kind] of [
  ['groupDraftIntent244.ts',helper,ts.ScriptKind.TS],
  ['groupDraftEscrow243.ts',escrow,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,textValue,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
