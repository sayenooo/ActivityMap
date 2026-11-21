import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {invitationMinuteKey142} from '../invitationRefresh142.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../invitationRefresh142.ts');
const dm=read('../DirectChatPanel.tsx');
const test82=read('./invitationSchedule82.test.mjs');
const test83=read('./invitationGroups83.test.mjs');

test('v142 UNIX epoch begins at minute bucket zero',()=>{
 assert.equal(invitationMinuteKey142(0),0);
});
test('v142 first second shares its minute with later seconds',()=>{
 assert.equal(invitationMinuteKey142(1),0);
 assert.equal(invitationMinuteKey142(30000),0);
});
test('v142 last millisecond before boundary remains in current minute',()=>{
 assert.equal(invitationMinuteKey142(59999),0);
});
test('v142 exact next-minute boundary invalidates memoized date hints',()=>{
 assert.equal(invitationMinuteKey142(60000),1);
 assert.equal(invitationMinuteKey142(60001),1);
});
test('v142 later clock minutes never round up prematurely',()=>{
 assert.equal(invitationMinuteKey142(119999),1);
 assert.equal(invitationMinuteKey142(120000),2);
});
test('v142 event minute-precision labels need no extra second granularity',()=>{
 const at=Date.parse('2026-11-21T09:42:00.000Z');
 assert.equal(invitationMinuteKey142(at),invitationMinuteKey142(at+59000));
 assert.notEqual(invitationMinuteKey142(at),invitationMinuteKey142(at+60000));
});
test('v142 explicit negative timestamps fail closed',()=>{
 for(const n of [-1,-60000,-Number.MAX_SAFE_INTEGER]){
  assert.equal(invitationMinuteKey142(n),null);
 }
});
test('v142 missing or malformed clocks fail closed',()=>{
 for(const n of [null,undefined,'60000','',true,false,{},[],new Date(60000)]){
  assert.equal(invitationMinuteKey142(n),null);
 }
});
test('v142 fractional times fail closed instead of silently rounding input',()=>{
 for(const n of [1.5,60000.5,-0.5,NaN]){
  assert.equal(invitationMinuteKey142(n),null);
 }
});
test('v142 infinities cannot become epoch-minute dependencies',()=>{
 assert.equal(invitationMinuteKey142(Infinity),null);
 assert.equal(invitationMinuteKey142(-Infinity),null);
});
test('v142 unsafe integer clocks are rejected',()=>{
 assert.equal(invitationMinuteKey142(Number.MAX_SAFE_INTEGER+1),null);
});
test('v142 exactly safe max clock is still representable',()=>{
 const result=invitationMinuteKey142(Number.MAX_SAFE_INTEGER);
 assert.equal(result,Math.floor(Number.MAX_SAFE_INTEGER/60000));
});
test('v142 helper is deterministic and does not mutate its input',()=>{
 for(const value of [0,60000,Date.parse('2026-11-21T16:00:00Z')]){
  assert.equal(invitationMinuteKey142(value),invitationMinuteKey142(value));
 }
});
test('v142 unknown clock is not treated as any real upcoming time',()=>{
 assert.equal(invitationMinuteKey142(undefined),null);
 assert.notEqual(invitationMinuteKey142(Date.now()),null);
});
test('v142 direct chat only memoizes already verified invitation filter output',()=>{
 assert.ok(dm.includes('const filteredInvitations80=useMemo(()=>filterChatInvitations80('));
 assert.ok(dm.includes('[invitationCards78,messages,userId,invitationSearch80,invitationDirection80]'));
});
test('v142 sorted invitations are memoized instead of reprocessed per chat render',()=>{
 assert.ok(dm.includes('const orderedInvitations82=useMemo(()=>organizeChatInvitations82('));
 assert.ok(dm.includes('filteredInvitations80,messageById,invitationSort82,invitationWindow82,now82'));
});
test('v142 sorting depends on search, sender, sort and upcoming inputs through the pipeline',()=>{
 assert.ok(dm.includes('[filteredInvitations80,messageById,invitationSort82,invitationWindow82,invitationMinute142,invitationTimezone142]'));
 assert.ok(dm.includes('invitationSearch80,invitationDirection80'));
});
test('v142 date grouping only recomputes when sorted rows or group selection change',()=>{
 assert.ok(dm.includes('const invitationGroups83=useMemo(()=>'));
 assert.ok(dm.includes('browseInvitationGroups83(orderedInvitations82,messageById,invitationGroup83,now82)'));
 assert.ok(dm.includes('[orderedInvitations82,messageById,invitationGroup83,invitationMinute142,invitationTimezone142]'));
});
test('v142 pager does not reverse all invitations again during unrelated typing',()=>{
 assert.ok(dm.includes('const invitationListSlice79=useMemo(()=>'));
 assert.ok(dm.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
 assert.ok(dm.includes('[invitationGroups83.rows,invitationListPage79]'));
});
test('v142 clock reads are still from current device time for every render',()=>{
 assert.ok(dm.includes('const now82=Date.now();'));
 assert.ok(dm.includes('const invitationMinute142=invitationMinuteKey142(now82);'));
});
test('v142 timezone changes invalidate local-date grouping even during the same minute',()=>{
 assert.ok(dm.includes('const invitationTimezone142=new Date(now82).getTimezoneOffset();'));
 assert.ok(dm.includes('invitationMinute142,invitationTimezone142]'));
});
test('v142 upcoming classification remains based on the real clock, not rounded minute start',()=>{
 assert.ok(dm.includes('filteredInvitations80,messageById,invitationSort82,invitationWindow82,now82'));
 assert.ok(dm.includes('invitationTimeHint82(details81.when,now82)'));
 assert.ok(!dm.includes('invitationTimeHint82(details81.when,invitationMinute142)'));
});
test('v142 validated input and server identity are still the same authenticated DM data',()=>{
 assert.ok(dm.includes('const messageById=useMemo(()=>new Map<string,DirectMessage>('));
 assert.ok(dm.includes('messages.map((item):[string,DirectMessage]=>[item.id,item])'));
 assert.ok(dm.includes('invitationCards78,messages,userId,invitationSearch80,invitationDirection80'));
});
test('v142 account changes reset invitation browsing state and filters',()=>{
 assert.ok(dm.includes("setInvitationSearch80('');setInvitationDirection80('all');"));
 assert.ok(dm.includes("setInvitationSort82('recent');setInvitationWindow82('all');"));
 assert.ok(dm.includes("setInvitationGroup83('all');"));
 assert.ok(dm.includes('},[peerId,userId]);'));
});
test('v142 opt-in invitation mini list and sender filters are unchanged',()=>{
 assert.ok(dm.includes('!searchOpen&&invitationCards78.length>1&&invitationListOpen79'));
 assert.ok(dm.includes('accessibilityLabel="Search activity invitations by title"'));
 assert.ok(dm.includes('accessibilityState={{selected:invitationDirection80===mode}}'));
});
test('v142 real Explore validation remains required for shared invitation events',()=>{
 assert.ok(dm.includes('Checks public Explore; does not reserve or join'));
 assert.ok(dm.includes('onOpenActivity74(current)'));
 assert.ok(dm.includes('onFindActivity72(current.title)'));
});
test('v142 pagination still clamps to authentic verified filtered entries',()=>{
 assert.ok(dm.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
 assert.ok(dm.includes('invitationGroups83.rows.length===0'));
 assert.ok(dm.includes('setInvitationListPage79(0);'));
});
test('v142 replies, reactions, search and sending use the original authorized APIs',()=>{
 for(const literal of [
  'onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}',
  'jumpToPrivateReply127(message.id)',
  'highlightSegments(message.content,searchText)',
  'onPress={()=>void send()}',
 ])assert.ok(dm.includes(literal),literal);
});
test('v142 does not add a background timer, new request or persistent message cache',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'setTimeout(', 'setInterval(', 'setMessages(', 'localStorage']){
  assert.ok(!helper.includes(forbidden),forbidden);
 }
 assert.ok(!helper.includes('content'));
 assert.ok(!helper.includes('sender_id'));
});
test('v142 old v82 v83 integration tests now expect the memoized pipeline',()=>{
 assert.ok(test82.includes("const orderedInvitations82=useMemo(()=>organizeChatInvitations82("));
 assert.ok(test83.includes("const orderedInvitations82=useMemo(()=>organizeChatInvitations82("));
 assert.ok(test83.includes("const invitationGroups83=useMemo(()=>"));
});
test('v142 TS helper and DM screen parse cleanly',()=>{
 for(const [name,source,kind] of [
  ['invitationRefresh142.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
