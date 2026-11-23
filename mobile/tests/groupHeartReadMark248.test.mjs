import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {rememberHeartReadMark248 as remember,clearHeartReadMark248 as clear,heartAwaitingFreshHistory248 as pending}
 from '../groupHeartReadMark248.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chat=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const clock=read('../groupHistoryClock221.ts');
const helper=read('../groupHeartReadMark248.ts');
const empty={revision:-1,marks:[]};

test('v248 no acknowledgement never shows syncing',()=>assert.equal(pending(empty,2,'m',0),false));
test('v248 confirmed ACK after failed GET may show syncing',()=>assert.equal(pending(remember(empty,2,'m',4),2,'m',4),true));
test('v248 fresh server history clears syncing even without my heart',()=>assert.equal(pending(remember(empty,2,'m',4),2,'m',5),false));
test('v248 optimistic edits and unrelated renders do not count as accepted GETs',()=>assert.equal(pending(remember(empty,2,'m',4),2,'m',4),true));
test('v248 successful GET before awaited reaction resolves supersedes old history',()=>assert.equal(pending(remember(empty,2,'m',4),2,'m',6),false));
test('v248 another message cannot inherit a quick-heart receipt',()=>assert.equal(pending(remember(empty,2,'m',4),2,'other',4),false));
test('v248 another group cannot inherit a quick-heart receipt',()=>assert.equal(pending(remember(empty,2,'m',4),3,'m',4),false));
test('v248 read sequence resets on new group without leaking a receipt',()=>assert.equal(pending(remember(empty,2,'m',4),3,'m',0),false));
test('v248 manual reaction clears only the target receipt',()=>{
 const record=remember(remember(empty,2,'one',2),2,'two',2);
 const next=clear(record,2,'one');
 assert.equal(pending(next,2,'one',2),false);
 assert.equal(pending(next,2,'two',2),true);
});
test('v248 invalid revisions and read sequences fail closed',()=>{
 for(const bad of [-1,Infinity,NaN,0.5,null,undefined,'1']){
   assert.strictEqual(remember(empty,bad,'m',0),empty);
   assert.strictEqual(remember(empty,2,'m',bad),empty);
   assert.equal(pending(remember(empty,2,'m',2),bad,'m',2),false);
   assert.equal(pending(remember(empty,2,'m',2),2,'m',bad),false);
 }
});
test('v248 invalid and optimistic message ids never produce receipts',()=>{
 for(const id of ['',null,undefined,{},'local-123','x'.repeat(129)]){
   assert.strictEqual(remember(empty,2,id,0),empty);
   assert.equal(pending(remember(empty,2,'m',0),2,id,0),false);
 }
});
test('v248 new valid gesture refreshes watermark for the same message',()=>{
 const record=remember(remember(empty,2,'m',1),2,'m',5);
 assert.equal(record.marks.length,1);
 assert.equal(pending(record,2,'m',5),true);
 assert.equal(pending(record,2,'m',6),false);
});
test('v248 bounded cache never grows beyond 100 message ids',()=>{
 let record=empty;
 for(let i=0;i<110;i++)record=remember(record,2,'msg'+String(i),1);
 assert.equal(record.marks.length,100);
 assert.equal(pending(record,2,'msg0',1),false);
 assert.equal(pending(record,2,'msg109',1),true);
});
test('v248 next group revision discards all previous marks',()=>{
 const record=remember(remember(empty,2,'old',8),3,'new',0);
 assert.equal(record.marks.length,1);
 assert.equal(pending(record,2,'old',8),false);
 assert.equal(pending(record,3,'new',0),true);
});
test('v248 stale manual-clear cannot alter another group',()=>{
 const record=remember(empty,3,'new',5);
 assert.strictEqual(clear(record,2,'new'),record);
});
test('v248 Explore and My Events pass the same verified read sequence',()=>{
 const prop='historyReadSeq248={historyClock221.current.lastApplied}';
 assert.ok(app.includes(prop));
 assert.ok(joined.includes(prop));
 assert.ok(chat.includes('historyReadSeq248: number;'));
 assert.ok(chat.includes('historyWriteBarrier248: () => number;'));
 assert.ok(app.includes('historyWriteBarrier248={()=>historyClock221.current.writeBarrier}'));
 assert.ok(joined.includes('historyWriteBarrier248={()=>historyClock221.current.writeBarrier}'));
 assert.ok(clock.includes('return canAcceptGroupHistory221(c,t)?{...c,lastApplied:t.sequence}:c;'));
});
test('v248 both entrypoints advance sequence only on accepted history GETs',()=>{
 for(const source of [app,joined]){
   const i=source.indexOf('function applyHistoryRead221(');
   const scope=source.slice(i,source.indexOf('function noteHistoryWrite221()',i));
   assert.ok(scope.includes('const after=acceptGroupHistory221(before,ticket);'));
   assert.ok(scope.includes('historyClock221.current=after;setMessages(rows);return true;'));
 }
});
test('v248.1 consults the verified write barrier AFTER server reaction completion',()=>{
 const fn=chat.slice(chat.indexOf('async function reactToMessage('),
  chat.indexOf('async function sendMedia('));
 const post=fn.indexOf('const success=await onReact(');
 const mark=fn.indexOf('rememberHeartReadMark248(heartReadMarks248.current,revision203,messageId,historyWriteBarrier248())');
 assert.ok(post>=0&&mark>post);
 assert.ok(fn.indexOf('if(success){')<mark);
 assert.ok(!fn.includes('readAtTap248'));
});
test('v248 writes mark only following confirmed current reaction callback',()=>{
 const fn=chat.slice(chat.indexOf('async function reactToMessage('),
  chat.indexOf('async function sendMedia('));
 assert.ok(fn.indexOf('if(success){')<fn.indexOf('heartReadMarks248.current=quickAdd240'));
 assert.ok(fn.includes('clearHeartReadMark248(heartReadMarks248.current,revision203,messageId)'));
 assert.ok(fn.includes('if(currentGroupSend202(revision203,reactionOwner218.current))'));
});
test('v248 FlatList re-renders when accepted history changes',()=>{
 assert.ok(chat.includes('const heartListExtra248=useMemo('));
 assert.ok(chat.includes('[heartReceiptView247,historyReadSeq248]'));
 assert.ok(chat.includes('extraData={heartListExtra248}'));
});
test('v248 post-write server truth supersedes stale sync visual',()=>{
 assert.ok(chat.includes('heartAwaitingFreshHistory248(heartReadMarks248.current,'));
 assert.ok(chat.includes('reactionOwner218.current.revision,item.id,historyReadSeq248)'));
 assert.ok(chat.includes('showHeartSync247&&reactionBusyId128!==item.id&&'));
 assert.ok(chat.includes('❤️ Added · syncing'));
});
test('v248 pure helper does not issue writes, fake counts or timers',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage','setTimeout(', 'reaction.count'])
  assert.ok(!helper.includes(bad),bad);
});
test('v248 helper, group view and both entrypoint TSX sources parse',()=>{
 for(const [name,source,kind] of [
  ['groupHeartReadMark248.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
  ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
