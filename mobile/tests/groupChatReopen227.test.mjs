import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {pauseGroupChatUntilVerified227,RECHECK_CHAT_NOTICE227} from '../groupRefreshRecovery225.ts';
import {nextGroupHistoryScope221,beginGroupHistoryRead221,canAcceptGroupHistory221,revokeGroupHistory223} from '../groupHistoryClock221.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const chat=read('../ChatScreen.tsx');
const helper=read('../groupRefreshRecovery225.ts');
const current={status:'ACTIVE',chat_id:'verified-A',notice:null,closes_at:'2026-11-24T11:00:00Z'};
const readonly={...current,status:'READ_ONLY',notice:'Event ended'};
const clock=()=>({scope:'A|user|token|explore|closed|foreground',revision:1,lastStarted:0,lastApplied:0,writeBarrier:0});

test('v227 previous verified ACTIVE is paused immediately when reopened',()=>{
 const changed=pauseGroupChatUntilVerified227(current);
 assert.equal(changed?.status,'READ_ONLY');
 assert.equal(changed?.notice,RECHECK_CHAT_NOTICE227);
 assert.equal(changed?.chat_id,current.chat_id);
 assert.equal(current.status,'ACTIVE');
});
test('v227 official read-only event notice stays unchanged',()=>{
 assert.strictEqual(pauseGroupChatUntilVerified227(readonly),readonly);
});
test('v227 no prior authorized chat remains null',()=>{
 assert.equal(pauseGroupChatUntilVerified227(null),null);
});
test('v227 repeated pause cannot silently enable write access',()=>{
 const paused=pauseGroupChatUntilVerified227(current);
 assert.strictEqual(pauseGroupChatUntilVerified227(paused),paused);
});
test('v227 reopened A changes the history clock scope',()=>{
 const c=clock();
 const changed=nextGroupHistoryScope221(c,c.scope.replace('|closed|','|open|'));
 assert.equal(changed.revision,c.revision+1);
 assert.equal(changed.lastStarted,0);
});
test('v227 stale GET from previous closed chat never applies after reopen',()=>{
 const old=beginGroupHistoryRead221(clock());
 const opened=nextGroupHistoryScope221(old.clock,old.clock.scope.replace('|closed|','|open|'));
 assert.equal(canAcceptGroupHistory221(opened,old.ticket),false);
});
test('v227 A closed/reopened twice has fresh history revision every time',()=>{
 let c=clock();
 for(const open of [true,false,true]){
  c=nextGroupHistoryScope221(c,open?clock().scope.replace('|closed|','|open|'):clock().scope);
 }
 assert.equal(c.revision,4);
});
test('v227 explicit open revokes old callbacks before changing UI state',()=>{
 const block=app.slice(app.indexOf('function openExploreChat227()'),
  app.indexOf('// Reset the one-shot People',app.indexOf('function openExploreChat227()')));
 const revoke=block.indexOf('revokeHistory223();');
 const pause=block.indexOf('setChat(previous=>pauseGroupChatUntilVerified227(previous));');
 const show=block.indexOf('setChatOpen(true);');
 assert.ok(revoke>=0&&pause>revoke&&show>pause);
});
test('v227 entry points all call the same verified reopen flow',()=>{
 assert.ok(app.includes('onOpenChat={openExploreChat227}'));
 assert.ok(app.includes('setChatMembersIntent67(true);\n              openExploreChat227();'));
 assert.ok(app.includes('setScreen(returning99.origin);\n                openExploreChat227();'));
});
test('v227 opening in non-Explore tab still initiates immediate access refresh',()=>{
 assert.ok(app.includes("(screen !== 'explore' && !chatOpen)"));
 assert.ok(app.includes('}, [token, selected?.id, screen, chatOpen, isForeground, chatRetryTick242]);'));
});
test('v227 same event open/closed state belongs to history scope',()=>{
 assert.ok(app.includes("chatOpen?'open':'closed',isForeground?'foreground':'background'"));
});
test('v227 reopening never directly calls a write API',()=>{
 const block=app.slice(app.indexOf('function openExploreChat227()'),
  app.indexOf('// Reset the one-shot People',app.indexOf('function openExploreChat227()')));
 for(const token of ['api<','api(','fetch(','setMessages(','onSend(','sendChatMessage(']){
  assert.equal(block.includes(token),false,token);
 }
});
test('v227 user cannot send during re-verification',()=>{
 assert.ok(chat.includes("const writable = chat.status === 'ACTIVE';"));
 assert.ok(app.includes("chat?.status !== 'ACTIVE'"));
});
test('v227 previously authorized history is not erased on harmless reopen',()=>{
 const block=app.slice(app.indexOf('function openExploreChat227()'),
  app.indexOf('// Reset the one-shot People',app.indexOf('function openExploreChat227()')));
 assert.ok(!block.includes('setMessages([])'));
});
test('v227 denied group still invalidates old history and clears messages',()=>{
 const block=app.slice(app.indexOf('function handleChatRefreshFailure225('),
  app.indexOf('async function refresh()',app.indexOf('function handleChatRefreshFailure225(')));
 assert.ok(block.includes('revokeHistory223();'));
 assert.ok(block.includes('setChat(null);setMessages([]);'));
});
test('v227 scopes and both components parse as TypeScript/TSX',()=>{
 for(const [name,src,kind] of [
 ['App.tsx',app,ts.ScriptKind.TSX],
 ['groupRefreshRecovery225.ts',helper,ts.ScriptKind.TS],
 ]){
  const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
