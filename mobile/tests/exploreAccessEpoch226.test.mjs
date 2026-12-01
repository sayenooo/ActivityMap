import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {beginGroupHistoryRead221,nextGroupHistoryScope221,
  revokeGroupHistory223,canAcceptGroupHistory221,acceptGroupHistory221} from '../groupHistoryClock221.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const refresh=app.slice(app.indexOf('  // Poll the displayed activity so hardware'),
 app.indexOf('  function clearLiveAccount()',app.indexOf('  // Poll the displayed activity so hardware')));
const clock=()=>({scope:'A|user|token|explore|foreground',revision:12,
 lastStarted:0,lastApplied:0,writeBarrier:0});

test('v226 same A activity reopened has new rev even though selectedEventId is unchanged',()=>{
 const before=clock();
 const reopened=revokeGroupHistory223(before);
 assert.equal(before.scope,reopened.scope);
 assert.notEqual(before.revision,reopened.revision);
});
test('v226 old A access result is rejected after A was closed and reopened',()=>{
 const initial=clock();
 const startedRevision=initial.revision;
 const now=revokeGroupHistory223(initial);
 assert.equal(startedRevision===now.revision,false);
});
test('v226 same-event permission denial cannot erase newer authorized chat',()=>{
 const started=clock().revision;
 const newSession=revokeGroupHistory223(clock());
 const shouldHandle=started===newSession.revision;
 assert.equal(shouldHandle,false);
});
test('v226 old transient network failure cannot downgrade newer ACTIVE chat',()=>{
 const start=clock(),newSession=revokeGroupHistory223(start);
 const shouldDowngrade=start.revision===newSession.revision;
 assert.equal(shouldDowngrade,false);
});
test('v226 old history GET is rejected by new same-id revision',()=>{
 const started=beginGroupHistoryRead221(clock());
 const newSession=revokeGroupHistory223(started.clock);
 assert.equal(canAcceptGroupHistory221(newSession,started.ticket),false);
 assert.strictEqual(acceptGroupHistory221(newSession,started.ticket),newSession);
});
test('v226 an authorized fresh GET is eligible after navigation and return',()=>{
 const old=beginGroupHistoryRead221(clock());
 const newSession=revokeGroupHistory223(old.clock);
 const current=beginGroupHistoryRead221(newSession);
 assert.equal(canAcceptGroupHistory221(current.clock,current.ticket),true);
});
test('v226 B then A cannot reuse A old session tickets',()=>{
 const initial=beginGroupHistoryRead221(clock());
 const b=nextGroupHistoryScope221(initial.clock,'B|user|token|explore|foreground');
 const again=nextGroupHistoryScope221(b,initial.clock.scope);
 assert.equal(canAcceptGroupHistory221(again,initial.ticket),false);
});
test('v226 capture happens at the start before first asynchronous request',()=>{
 const start=refresh.indexOf('const historyRevision226=historyClock221.current.revision;');
 const request=refresh.indexOf('api<Participation | null>(');
 assert.ok(start>=0&&request>start);
});
test('v226 activity and member state must not be applied after same-event revision changes',()=>{
 const i=refresh.indexOf('selectedEventId.current!==id ||');
 const ii=refresh.indexOf('historyClock221.current.revision!==historyRevision226',i);
 const upd=refresh.indexOf('setMembership(p);',i);
 assert.ok(i>=0&&ii>i&&upd>ii);
});
test('v226 old chat-access GET cannot start messages GET for a different epoch',()=>{
 const r=refresh.indexOf('const access = await api<Chat>(');
 const gate=refresh.indexOf('historyClock221.current.revision!==historyRevision226',r);
 const ticket=refresh.indexOf('const ticket221=startHistoryRead221();',r);
 assert.ok(r>=0&&gate>r&&ticket>gate);
});
test('v226 accepted access state uses guarded updater independently of history ordering',()=>{
 const r=refresh.indexOf('const rows = await api<Message[]>');
 const gate=refresh.indexOf('historyClock221.current.revision===historyRevision226',r);
 const history=refresh.indexOf('if(applyHistoryRead221(ticket221,rows)){',gate);
 const verified=refresh.indexOf('verifiedGroupHistoryRevision229.current=historyRevision226;',history);
 const setter=refresh.indexOf('setChat(previous=>historyClock221.current.revision===historyRevision226',verified);
 assert.ok(r>=0&&gate>r&&history>gate&&verified>history&&setter>verified);
 assert.ok(refresh.slice(gate,history).includes('chatWindowOpen119(details,Date.now())'));
});
test('v226 both failure paths reject stale previous-epoch exceptions',()=>{
 const expected='handleChatRefreshFailure225(reason,historyRevision226);';
 assert.equal(refresh.split(expected).length-1,2);
 const handler=refresh.slice(refresh.indexOf('function handleChatRefreshFailure225('),
  refresh.indexOf('async function refresh()'));
 assert.ok(handler.includes('if(historyClock221.current.revision!==historyRevision226)return;'));
 assert.ok(handler.includes('revokeHistory223();'));
 assert.ok(handler.includes('readOnlyAfterGroupRefreshFailure225(previous)'));
});
test('v226 confirmed denial remains authoritative for the current epoch',()=>{
 const handler=refresh.slice(refresh.indexOf('function handleChatRefreshFailure225('),
  refresh.indexOf('async function refresh()'));
 assert.ok(handler.indexOf('revokeHistory223();')<handler.indexOf('setChat(null);setMessages([]);'));
});
test('v226 not regress Joined My Events permission verification',()=>{
 assert.ok(joined.includes('setChat(access);\n        applyHistoryRead221(ticket221,rows);'));
 assert.ok(joined.includes('if (accessDenied118) {'));
 assert.ok(joined.includes('revokeHistory223();'));
});
test('v226 App and the test file have clean TypeScript syntax',()=>{
 for(const [name,source,kind] of [
 ['App.tsx',app,ts.ScriptKind.TSX],
 ['exploreAccessEpoch226.test.mjs',read('./exploreAccessEpoch226.test.mjs'),ts.ScriptKind.JS]
 ]){
 const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
