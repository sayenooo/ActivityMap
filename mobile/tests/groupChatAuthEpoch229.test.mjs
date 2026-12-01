import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {isVerifiedChatEpoch229} from '../groupChatAuthEpoch229.ts';
import {nextGroupHistoryScope221,revokeGroupHistory223} from '../groupHistoryClock221.ts';
import {pauseGroupChatUntilVerified227} from '../groupRefreshRecovery225.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const src=read('../groupChatAuthEpoch229.ts');
const history={scope:'A|account|token|explore|open|foreground',revision:5,lastStarted:0,lastApplied:0,writeBarrier:0};
const chat={chat_id:'A',status:'ACTIVE',notice:null,closes_at:'2026-11-24T13:00:00Z'};
const poll=app.slice(app.indexOf('  // Poll the displayed activity so hardware'),
 app.indexOf('  function clearLiveAccount()',app.indexOf('  // Poll the displayed activity so hardware')));

test('v229 no verified epoch denies writing by default',()=>{
 assert.equal(isVerifiedChatEpoch229(null,5),false);
});
test('v229 a completed same-epoch authorization enables writing',()=>{
 assert.equal(isVerifiedChatEpoch229(5,5),true);
});
test('v229 background transition invalidates old foreground permission',()=>{
 const background=nextGroupHistoryScope221(history,history.scope.replace('foreground','background'));
 assert.equal(isVerifiedChatEpoch229(5,background.revision),false);
});
test('v229 foreground return needs fresh access even with same event A',()=>{
 const bg=nextGroupHistoryScope221(history,history.scope.replace('foreground','background'));
 const fg=nextGroupHistoryScope221(bg,history.scope);
 assert.equal(isVerifiedChatEpoch229(5,fg.revision),false);
});
test('v229 closing and reopening same group changes write epoch',()=>{
 const closed=nextGroupHistoryScope221(history,history.scope.replace('|open|','|closed|'));
 const reopened=nextGroupHistoryScope221(closed,history.scope);
 assert.equal(isVerifiedChatEpoch229(5,reopened.revision),false);
});
test('v229 explicit permission denial invalidates former ACTIVE session',()=>{
 assert.equal(isVerifiedChatEpoch229(5,revokeGroupHistory223(history).revision),false);
});
test('v229 A to B to A has no old write authority',()=>{
 const b=nextGroupHistoryScope221(history,history.scope.replace('A|','B|'));
 const a=nextGroupHistoryScope221(b,history.scope);
 assert.equal(isVerifiedChatEpoch229(5,a.revision),false);
});
test('v229 safe nonverified UI is read-only without losing confirmed messages',()=>{
 const status=isVerifiedChatEpoch229(null,history.revision)?chat:pauseGroupChatUntilVerified227(chat);
 assert.equal(status?.status,'READ_ONLY');
 assert.equal(status?.chat_id,'A');
 assert.equal(chat.status,'ACTIVE');
});
test('v229 fully verified chat remains ACTIVE in same revision',()=>{
 const status=isVerifiedChatEpoch229(5,history.revision)?chat:pauseGroupChatUntilVerified227(chat);
 assert.strictEqual(status,chat);
});
test('v229 malformed epochs cannot authorize a chat',()=>{
 for(const bad of [null,undefined,NaN,Infinity,-1,1.5,'5',false,{},[]]){
  assert.equal(isVerifiedChatEpoch229(bad,5),false);
  assert.equal(isVerifiedChatEpoch229(5,bad),false);
 }
});
test('v229 pending revoked request never becomes valid through write barriers',()=>{
 const revoked=revokeGroupHistory223(history);
 assert.equal(isVerifiedChatEpoch229(5,revoked.revision),false);
});
test('v229 source displays read-only on foreground resume before new GET',()=>{
 assert.ok(app.includes('const verifiedChat229=chat&&isVerifiedChatEpoch229('));
 assert.ok(app.includes('chat={verifiedChat229} messages={verifiedGroupRows277}'));
 assert.ok(app.includes('const verifiedGroupRows277=verifiedGroupMessages277('));
 assert.ok(app.includes('chatOpen && selected && verifiedChat229 && token'));
});
test('v229 each message mutation checks verified write authority',()=>{
 const block=app.slice(app.indexOf('async function sendChatMessage('),
   app.indexOf('async function sendForwardText('));
 assert.ok((block.match(/canWriteCurrentGroup229\(\)/g)||[]).length>=6);
 for(const key of ['sendChatMessage','editChatMessage','deleteChatMessage',
  'uploadChatMedia','sendChatMedia','reactChatMessage']){
  assert.ok(block.includes('function '+key+'('),key);
 }
});
test('v229 Forward cannot bypass the current group verification',()=>{
 assert.ok(app.includes('mayForwardToCurrentGroup228(target.id,'));
 assert.ok(app.includes("visible231?.kind==='explore'?visible231.id:null,verifiedChat229?.status??null"));
 assert.ok(app.includes('needsJoinedForwardPreflight231(target.id,visible231)'));
 assert.ok(app.includes("freshAccess231.status!=='ACTIVE'"));
});
test('v229 transient outages synchronously suspend previous write authority',()=>{
 const handler=poll.slice(poll.indexOf('function handleChatRefreshFailure225('),
  poll.indexOf('async function refresh()'));
 const gate=handler.indexOf('if(historyClock221.current.revision!==historyRevision226)return;');
 const invalidate=handler.indexOf('verifiedGroupHistoryRevision229.current=null;');
 assert.ok(gate>=0&&invalidate>gate);
 assert.ok(handler.includes('readOnlyAfterGroupRefreshFailure225(previous)'));
});
test('v229 only validated chat access AND history restore write authority',()=>{
 const access=poll.indexOf('const access = await api<Chat>(');
 const history=poll.indexOf('const rows = await api<Message[]>',access);
 const validate=poll.indexOf("!['ACTIVE','READ_ONLY'].includes(access.status)",history);
 const verified=poll.indexOf('verifiedGroupHistoryRevision229.current=historyRevision226;',validate);
 const assign=poll.indexOf('setChat(previous=>',verified);
 assert.ok(access>=0&&history>access&&validate>history&&verified>validate&&assign>verified);
 assert.ok(poll.includes('!Array.isArray(rows)'));
});
test('v229 revocation clears verification marker immediately',()=>{
 const block=app.slice(app.indexOf('function revokeHistory223()'),
  app.indexOf('function openExploreChat227()'));
 assert.ok(block.includes('revokeGroupHistory223(historyClock221.current)'));
 assert.ok(block.includes('verifiedGroupHistoryRevision229.current=null;'));
});
test('v229 no auth token or side effects inside pure verification helper',()=>{
 for(const bad of ['fetch(','api(','token','SecureStore','AsyncStorage','setTimeout('])
  assert.ok(!src.includes(bad),bad);
});
test('v229 both source files retain TypeScript/TSX syntax',()=>{
 for(const [name,s,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['groupChatAuthEpoch229.ts',src,ts.ScriptKind.TS],
 ]){
  const tree=ts.createSourceFile(name,s,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
