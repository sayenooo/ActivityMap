import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {countNewIncoming137,newIncomingLabel137} from '../newIncomingHint137.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../newIncomingHint137.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const row=(id,sender_id='friend',rest={})=>({
 id,sender_id,content:'Hello',sent_at:'2026-11-21T12:00:00Z',...rest,
});
const previous=[row('a'),row('b','me')];
const check=(current,history=true,prior=previous,userId='me')=>
 countNewIncoming137(prior,current,userId,history);

test('v137 no prior baseline never invents new messages on first load',()=>{
 assert.equal(check([row('a')],true,[]),0);
});
test('v137 no current messages means no new-message badge',()=>{
 assert.equal(check([]),0);
});
test('v137 previously loaded unchanged history gives zero new messages',()=>{
 assert.equal(check([...previous]),0);
});
test('v137 a new server-confirmed incoming message is counted only when reading older history',()=>{
 assert.equal(check([...previous,row('c')]),1);
});
test('v137 when already at latest the same incoming message never increments a badge',()=>{
 assert.equal(check([...previous,row('c')],false),0);
});
test('v137 own outgoing messages do not count as incoming',()=>{
 assert.equal(check([...previous,row('c','me')]),0);
});
test('v137 a run of incoming messages counts each unique server message',()=>{
 assert.equal(check([...previous,row('c'),row('d'),row('e')]),3);
});
test('v137 mixed own and incoming messages count only incoming',()=>{
 assert.equal(check([...previous,row('c','me'),row('d'),row('e','me'),row('f')]),2);
});
test('v137 edits to existing message IDs never count as new',()=>{
 assert.equal(check([row('a','friend',{content:'Edited',edited_at:'now'}),previous[1]]),0);
});
test('v137 new reactions or read receipts on old IDs never count as arrivals',()=>{
 assert.equal(check([row('a','friend',{reactions:[{emoji:'❤️'}]}),
  row('b','me',{read_at:'2026-11-21T13:00Z'})]),0);
});
test('v137 deleted incoming messages cannot increment the badge',()=>{
 assert.equal(check([...previous,row('c','friend',{deleted_at:'2026-11-21T13:00:00Z'})]),0);
});
test('v137 deleted previous anchor can still anchor a stable current thread',()=>{
 const old=[row('a'),row('b','me',{deleted_at:'now'})];
 assert.equal(check([row('a'),old[1],row('c')],true,old),1);
});
test('v137 no prior last-message anchor means replacement is not presented as new',()=>{
 assert.equal(check([row('x'),row('y')]),0);
});
test('v137 old history prepended before existing anchor never counts as a fresh arrival',()=>{
 assert.equal(check([row('older'),...previous]),0);
});
test('v137 a single incoming message before the anchor does not count',()=>{
 assert.equal(check([row('c'),...previous]),0);
});
test('v137 duplicate IDs from any previous record do not count',()=>{
 assert.equal(check([...previous,row('a'),row('b','friend')]),0);
});
test('v137 duplicate new incoming IDs count at most once',()=>{
 assert.equal(check([...previous,row('c'),row('c'),row('d')]),2);
});
test('v137 local optimistic outgoing IDs never count as received',()=>{
 assert.equal(check([...previous,row('local-1','friend')]),0);
});
test('v137 invalid incoming IDs cannot produce an unread-looking badge',()=>{
 for(const id of ['',null,42,'a'.repeat(129),'local-direct-123']){
  assert.equal(check([...previous,row(id)]),0);
 }
});
test('v137 invalid sender IDs do not produce a new-message hint',()=>{
 for(const sender of ['',null,1,{},undefined]){
  assert.equal(check([...previous,row('c','friend',{sender_id:sender})]),0);
 }
});
test('v137 missing or malformed user IDs fail closed',()=>{
 // Call the actual helper: the test-only check() fixture defaults userId to 'me'
 // when explicitly passed undefined, masking the case we intend to verify.
 for(const id of ['',null,undefined,12,{}]){
  assert.equal(countNewIncoming137(previous,[...previous,row('c')],id,true),0);
 }
});
test('v137 malformed collections and malformed previous anchor fail closed',()=>{
 for(const value of [null,undefined,{},'not a list']){
  assert.equal(countNewIncoming137(value,previous,'me',true),0);
  assert.equal(countNewIncoming137(previous,value,'me',true),0);
 }
 assert.equal(check([...previous,row('c')],true,[row('a'),row('')]),0);
});
test('v137 only literal true history mode may increment the badge',()=>{
 // Avoid check()'s history=true default for an explicit undefined value.
 for(const value of [undefined,null,0,1,'true',{},[]]){
  assert.equal(countNewIncoming137(previous,[...previous,row('c')],'me',value),0);
 }
});
test('v137 count caps at 100 and 100 is labeled 99+',()=>{
 const additions=Array.from({length:130},(_,i)=>row('x'+i));
 assert.equal(check([...previous,...additions]),100);
 assert.equal(newIncomingLabel137(100),'99+');
});
test('v137 count label is simple and does not imply server unread receipts',()=>{
 assert.equal(newIncomingLabel137(1),'1');
 assert.equal(newIncomingLabel137(9),'9');
 assert.equal(newIncomingLabel137(99),'99');
 assert.equal(newIncomingLabel137(101),'99+');
});
test('v137 invalid or empty count never makes a badge label',()=>{
 for(const n of [-1,0,NaN,Infinity,-Infinity,null,undefined,1.5,'2',{}])
  assert.equal(newIncomingLabel137(n),'');
});
test('v137 model is deterministic and does not mutate either message list',()=>{
 const now=[...previous,row('c')];
 const before=JSON.stringify({previous,now});
 assert.equal(check(now),check(now));
 assert.equal(JSON.stringify({previous,now}),before);
});
test('v137 DM computes the count only from server-authenticated messages',()=>{
 assert.ok(direct.includes('countNewIncoming137(previous.rows,messages,userId,!followLatest.current)'));
 assert.ok(direct.includes('const directScope137=peerId+\'|\'+userId;'));
 assert.ok(direct.includes('seenDirect137.current={scope:directScope137,rows:messages};'));
 assert.ok(!direct.includes('countNewIncoming137(pendingDirect131'));
});
test('v137 group computes only from verified incoming message props, not outbox',()=>{
 assert.ok(group.includes('countNewIncoming137(previous.rows,messages,userId,!nearBottom.current)'));
 assert.ok(group.includes('seenGroup137.current={scope:groupScope137,rows:messages};'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(!group.includes('countNewIncoming137(visibleMessages'));
});
test('v137 group unread hint clears when the user scrolls back to latest',()=>{
 assert.ok(group.includes('if(atBottom)setNewIncoming137(0);'));
 assert.ok(group.includes('setShowJumpToLatest(messages.length > 5 && !atBottom)'));
 assert.ok(group.includes('setNewIncoming137(0);\n    list.current?.scrollToEnd({ animated: true });'));
});
test('v137 DM unread hint clears when at latest or after explicit Send',()=>{
 assert.ok(direct.includes('if(bottom)setNewIncoming137(0);'));
 assert.ok(direct.includes('followLatest.current=true;setAtBottom(true);setNewIncoming137(0);'));
 assert.ok(direct.includes('scroll.current?.scrollToEnd({animated:true})'));
});
test('v137 button keeps original jump handlers with accessible count labels',()=>{
 assert.ok(group.includes('accessibilityLabel="Jump to latest message"'));
 assert.ok(group.includes('onPress={jumpToLatest}'));
 assert.ok(group.includes('Latest messages ↓{newIncoming137>0?'));
 assert.ok(direct.includes('accessibilityLabel="Jump to latest private message"'));
 assert.ok(direct.includes('↓ Latest{newIncoming137>0?'));
 for(const ui of [group,direct]){
  assert.ok(ui.includes('newIncomingLabel137(newIncoming137)'));
  assert.ok(ui.includes('accessibilityLiveRegion="polite"'));
 }
});
test('v137 unread counts reset on chat and user switches, without persisted data',()=>{
 assert.ok(group.includes('if(previous.scope!==groupScope137){'));
 assert.ok(group.includes('setNewIncoming137(0);return;'));
 assert.ok(direct.includes('if(previous.scope!==directScope137){'));
 assert.ok(direct.includes('setNewIncoming137(0);return;'));
 assert.ok(direct.includes('},[peerId,userId,token]);'));
});
test('v137 existing manual search, reply, gestures and permission gates remain intact',()=>{
 assert.ok(group.includes('const link=replyJump127(visibleMessages,sourceId)'));
 assert.ok(group.includes('chat.status === \'ACTIVE\''));
 assert.ok(group.includes('messageSwipe128(dx,dy'));
 assert.ok(direct.includes('action.jumpReply(message.id)'));
 assert.ok(direct.includes('onPress={()=>beginDirectEdit(selectedMessage)}'));
 assert.ok(direct.includes('message.sender_id===userId'));
});
test('v137 new helper never sends, fetches, marks read, stores text or guesses accounts',()=>{
 for(const forbidden of ['fetch(', 'api(', 'onRead(', 'read_at:', 'setMessages(',
  'AsyncStorage', 'SecureStore', 'localStorage', 'setInterval(', 'setTimeout('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v137 helper and both screens parse as valid TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['newIncomingHint137.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
