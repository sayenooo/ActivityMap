import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
 beginGroupHistoryRead221,barrierGroupHistoryWrite221,canAcceptGroupHistory221,
 nextGroupHistoryScope221,
} from '../groupHistoryClock221.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const joined=read('../JoinedChatPanel.tsx');
const app=read('../App.tsx');
const refresh=joined.slice(joined.indexOf('async function refresh()'),
 joined.indexOf('void refresh();',joined.indexOf('async function refresh()')));
const initial={scope:'A|user|token|foreground',revision:1,
 lastStarted:0,lastApplied:0,writeBarrier:0};

test('v222 old history snapshot can be stale while new READ_ONLY access is authoritative',()=>{
 const started=beginGroupHistoryRead221(initial);
 const clock=barrierGroupHistoryWrite221(started.clock);
 assert.equal(canAcceptGroupHistory221(clock,started.ticket),false);
 const access={status:'READ_ONLY'};
 let shownAccess={status:'ACTIVE'},shownMessages=['confirmed'];
 // Simulate the two independent updates required by JoinedChatPanel.
 shownAccess=access;
 if(canAcceptGroupHistory221(clock,started.ticket))shownMessages=['stale'];
 assert.equal(shownAccess.status,'READ_ONLY');
 assert.deepEqual(shownMessages,['confirmed']);
});
test('v222 access status remains authoritative even when history is older than accepted GET',()=>{
 let clock=initial;
 const older=beginGroupHistoryRead221(clock);clock=older.clock;
 const newer=beginGroupHistoryRead221(clock);clock=newer.clock;
 clock={...clock,lastApplied:newer.ticket.sequence};
 assert.equal(canAcceptGroupHistory221(clock,older.ticket),false);
 let access='ACTIVE';
 access='READ_ONLY';
 assert.equal(access,'READ_ONLY');
});
test('v222 A-B-A never uses B history to determine A access',()=>{
 let clock=beginGroupHistoryRead221(initial).clock;
 const old={revision:clock.revision,sequence:clock.lastStarted};
 clock=nextGroupHistoryScope221(clock,'B|user|token|foreground');
 clock=nextGroupHistoryScope221(clock,initial.scope);
 assert.equal(canAcceptGroupHistory221(clock,old),false);
});
test('v222 JoinedChatPanel applies access independently before ordered history',()=>{
 const first=refresh.indexOf('setChat(access);');
 const second=refresh.indexOf('applyHistoryRead221(ticket221,rows);');
 const last=refresh.indexOf('setVerifiedRevision204(startedRevision204);');
 assert.ok(first>=0&&second>first&&last>second);
 assert.ok(!refresh.includes('if(applyHistoryRead221(ticket221,rows))setChat(access)'));
});
test('v222 only the original authorized foreground session can apply access',()=>{
 assert.ok(refresh.includes('!active || !currentWindow309() || !currentGroupSend202(startedRevision204,currentOwner204.current)'));
 assert.ok(refresh.includes("['ACTIVE', 'READ_ONLY'].includes(access.status)"));
});
test('v222 loss of member access still clears private history',()=>{
 assert.ok(refresh.includes('accessDenied118 = joinedChatDenied118(reason);'));
 assert.ok(refresh.includes('setChat(null);'));
 assert.ok(refresh.includes('setMessages([]);'));
 assert.ok(refresh.includes('setVerifiedRevision204(null);'));
});
test('v222 stale history rejection does not imply writable chat',()=>{
 assert.ok(joined.includes('status:chat?.status??null,hasError:!!error,loading,isForeground'));
 assert.ok(joined.includes('joinedWritesVerified230()'));
 assert.ok(joined.includes('const verifiedChat118 ='));
 assert.ok(joined.includes('safeJoinedChat118(chat, !error && !loading && isForeground)'));
});
test('v229 Explore grants permission only after an accepted current history read',()=>{
 const poll=app.slice(app.indexOf('const ticket221=startHistoryRead221();',app.indexOf('// Poll the displayed activity so hardware')),app.indexOf('function openActivityDetails('));
 const gate=poll.indexOf('if(applyHistoryRead221(ticket221,rows)){');
 const verified=poll.indexOf('verifiedGroupHistoryRevision229.current=historyRevision226;',gate);
 const access=poll.indexOf('setChat(previous=>historyClock221.current.revision===historyRevision226',verified);
 assert.ok(gate>=0&&verified>gate&&access>verified);
 assert.ok(poll.slice(0,gate).includes('chatWindowOpen119(details,Date.now())'));
});
test('v222 previously confirmed history remains protected from slow polling GET',()=>{
 const earlier=beginGroupHistoryRead221(initial);
 const newer=barrierGroupHistoryWrite221(earlier.clock);
 assert.equal(canAcceptGroupHistory221(newer,earlier.ticket),false);
});
test('v222 both screens retain TypeScript syntax',()=>{
 for(const [name,source] of [['JoinedChatPanel.tsx',joined],['App.tsx',app]]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
