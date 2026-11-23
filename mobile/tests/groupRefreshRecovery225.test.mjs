import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
 groupRefreshDenied225,readOnlyAfterGroupRefreshFailure225,OFFLINE_CHAT_NOTICE225,
} from '../groupRefreshRecovery225.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const helper=read('../groupRefreshRecovery225.ts');
const screen=read('../ChatScreen.tsx');
const active={chat_id:'A',status:'ACTIVE',notice:null,closes_at:'2026-11-23T21:00:00Z'};
const closed={...active,status:'READ_ONLY',notice:'Event finished'};
const refresh=app.slice(app.indexOf('  // Poll the displayed activity so hardware'),
 app.indexOf('  function clearLiveAccount()',app.indexOf('  // Poll the displayed activity so hardware')));
test('v225 503 is temporary',()=>{assert.equal(groupRefreshDenied225({status:503}),false);});
test('v225 500 is temporary',()=>{assert.equal(groupRefreshDenied225({status:500}),false);});
test('v225 timeout is temporary',()=>{assert.equal(groupRefreshDenied225(new Error('Request timed out. Check your network and retry.')),false);});
test('v225 offline exception is temporary',()=>{assert.equal(groupRefreshDenied225(new Error('Cannot connect to ActivityMap.')),false);});
test('v225 rate limited is temporary',()=>{assert.equal(groupRefreshDenied225({status:429}),false);});
test('v225 invalid response is not auth loss',()=>{assert.equal(groupRefreshDenied225(new Error('Invalid response')),false);});
test('v225 unknown and null reasons are not denials',()=>{for(const e of [null,undefined,false,{},'no',0])assert.equal(groupRefreshDenied225(e),false);});
test('v225 401 denies',()=>{assert.equal(groupRefreshDenied225({status:401}),true);});
test('v225 403 denies',()=>{assert.equal(groupRefreshDenied225({status:403}),true);});
test('v225 404 denies',()=>{assert.equal(groupRefreshDenied225({status:404}),true);});
test('v225 410 denies',()=>{assert.equal(groupRefreshDenied225({status:410}),true);});
test('v225 shared API 401 error denies',()=>{assert.equal(groupRefreshDenied225(new Error('Please sign in again.')),true);});
test('v225 active chat becomes read-only with same id',()=>{const c=readOnlyAfterGroupRefreshFailure225(active);assert.equal(c.status,'READ_ONLY');assert.equal(c.chat_id,active.chat_id);assert.equal(c.closes_at,active.closes_at);assert.equal(c.notice,OFFLINE_CHAT_NOTICE225);assert.equal(active.status,'ACTIVE');});
test('v225 legit read-only remains',()=>{assert.strictEqual(readOnlyAfterGroupRefreshFailure225(closed),closed);});
test('v225 no verified chat stays null',()=>{assert.equal(readOnlyAfterGroupRefreshFailure225(null),null);});
test('v225 degrade is idempotent',()=>{const a=readOnlyAfterGroupRefreshFailure225(active);assert.strictEqual(readOnlyAfterGroupRefreshFailure225(a),a);assert.notStrictEqual(a,active);});
test('v225 malformed status not denial',()=>{for(const e of ['403',null,NaN])assert.equal(groupRefreshDenied225({status:e}),false);});

test('v225 both polling failures use one safe auth/error discriminator',()=>{
 assert.ok(refresh.includes('function handleChatRefreshFailure225(reason:unknown,historyRevision226:number)'));
 assert.equal(refresh.split('handleChatRefreshFailure225(reason,historyRevision226);').length-1,2);
 assert.ok(refresh.includes('if(groupRefreshDenied225(reason))'));
});
test('v225 denied access revokes history and hides prior messages',()=>{
 const handler=refresh.slice(refresh.indexOf('function handleChatRefreshFailure225('),
  refresh.indexOf('async function refresh()'));
 assert.ok(handler.includes('revokeHistory223();'));
 assert.ok(handler.includes('setChat(null);setMessages([]);'));
});
test('v225 temporary failures never wipe previously verified messages',()=>{
 const handler=refresh.slice(refresh.indexOf('function handleChatRefreshFailure225('),
  refresh.indexOf('async function refresh()'));
 const temporary=handler.slice(handler.indexOf('}else{'));
 assert.ok(temporary.includes('readOnlyAfterGroupRefreshFailure225(previous)'));
 assert.ok(!temporary.includes('setMessages('));
 assert.ok(temporary.includes('historyClock221.current.revision===historyRevision226'));
});
test('v225 success still restores authoritative chat access and fresh history',()=>{
 assert.ok(refresh.includes('setChat(previous=>historyClock221.current.revision===historyRevision226'));
 assert.ok(refresh.includes('if(applyHistoryRead221(ticket221,rows)){'));
 assert.ok(refresh.includes('verifiedGroupHistoryRevision229.current=historyRevision226;'));
 assert.ok(refresh.includes('selectedEventId.current===id'));
 assert.ok(refresh.includes('selectedEventId.current!==id'));
});
test('v225 read-only status disables the existing composer',()=>{
 assert.ok(screen.includes("const writable = chat.status === 'ACTIVE';"));
 assert.ok(app.includes("chat?.status !== 'ACTIVE'"));
});
test('v225 type and JSX parse without source syntax diagnostics',()=>{
 for(const [name,code,kind] of [
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['groupRefreshRecovery225.ts',helper,ts.ScriptKind.TS],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
