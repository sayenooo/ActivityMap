import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const groupStart=group.indexOf('  function sendSelectedReply() {');
const groupEnd=group.indexOf('  async function reactToMessage(',groupStart);
const dmStart=direct.indexOf('  async function send(){');
const dmEnd=direct.indexOf('  async function editOwnMessage()',dmStart);
const groupSend=group.slice(groupStart,groupEnd);
const dmSend=direct.slice(dmStart,dmEnd);

test('v267 both send handlers are scoped source blocks',()=>{
 assert.ok(groupStart>0&&groupEnd>groupStart);
 assert.ok(dmStart>0&&dmEnd>dmStart);
});
test('v267 group rejects unavailable, inactive and duplicate sends before viewport reset',()=>{
 const gate=groupSend.indexOf('if (!draftReady250||draftError250||busy || !writable');
 const newViewport=groupSend.indexOf('cancelGroupSearchJump145();');
 assert.ok(gate>=0&&newViewport>gate);
 assert.ok(groupSend.includes('!isForeground||'));
 assert.ok(groupSend.includes('submitGuard.current === content) return;'));
 assert.ok(groupSend.includes('submitGuard.current = content;'));
});
test('v267 group resets search, reply retry and active match only after send accepted',()=>{
 const block=groupSend.slice(groupSend.indexOf('cancelGroupSearchJump145();'),
  groupSend.indexOf('nearBottom.current = true;'));
 assert.ok(block.includes('cancelGroupReplyJump266()'));
 assert.ok(block.includes('closeSearch()'));
 assert.ok(block.includes('setReplyJourney127(null)'));
 assert.ok(block.includes('setDayBrowseOpen141(false)'));
 assert.ok(group.includes("function closeSearch() {\n    setSearchOpen(false);\n    setSearchQuery('');\n    setSelectedMatchId(null);"));
});
test('v267 group latest-scroll anchor is set before optimistic bubble added',()=>{
 const anchor=groupSend.indexOf('nearBottom.current = true;');
 const bubble=groupSend.indexOf('setOutbox(previous =>');
 assert.ok(anchor>=0&&bubble>anchor);
 assert.ok(group.includes("if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });"));
});
test('v267 group send retains the original reply ID before resetting reply UI',()=>{
 const id=groupSend.indexOf('const replyToId = replyTo?.id;');
 const reset=groupSend.indexOf('setReplyTo(null);');
 const dispatch=groupSend.indexOf('dispatchGroupSend204(()=>onSend(content, replyToId))');
 assert.ok(id>=0&&reset>id&&dispatch>reset);
 assert.ok(groupSend.includes('reply_to_id: replyToId'));
});
test('v267 group send never removes the keyboard or replaces the editor',()=>{
 assert.ok(!groupSend.includes('Keyboard.dismiss()'));
 assert.ok(!groupSend.includes('replyComposerRef183.current?.blur()'));
 assert.ok(!groupSend.includes('setInputFocused135(false)'));
 assert.ok(group.includes('ref={replyComposerRef183}'));
 assert.ok(group.includes('submitBehavior="newline"'));
});
test('v267 group remains server-confirmed, never auto retries ambiguous sends',()=>{
 assert.ok(groupSend.includes('chatDraftVault106.captureSend252('));
 assert.ok(groupSend.includes('if (!saved || !saved.id) throw new Error('));
 assert.ok(groupSend.includes('Not confirmed. Check the chat before sending again.'));
 assert.ok(!groupSend.includes('setTimeout('));
});
test('v267 private send rejects missing draft and pending send before search reset',()=>{
 const gate=dmSend.indexOf('if(!draftReady70||draftLoadError70||!content');
 const reset=dmSend.indexOf('setSearchOpen(false);');
 assert.ok(gate>=0&&reset>gate);
 assert.ok(dmSend.includes('sendLock.current||!isForeground)return;'));
});
test('v267 private send validates original reply before closing search',()=>{
 const original=dmSend.indexOf('directVisibleIndex156(messages,replyId)<0');
 const reset=dmSend.indexOf('setSearchOpen(false);');
 assert.ok(original>=0&&reset>original);
 assert.ok(dmSend.includes('Original message unavailable. Cancel Reply to send your message.'));
});
test('v267 private send owns a locked optimistic attempt before clearing search',()=>{
 const lock=dmSend.indexOf('sendLock.current=true;setSending(true)');
 const reset=dmSend.indexOf('setSearchOpen(false);');
 const bubble=dmSend.indexOf('setPendingDirect131(rows=>');
 assert.ok(lock>=0&&reset>lock&&bubble>reset);
});
test('v267 private send cancels virtualized jumps and clears search selection',()=>{
 const start=dmSend.indexOf('cancelPendingVirtualJump159();');
 const next=dmSend.indexOf('followLatest.current=true;setAtBottom(true);');
 const block=dmSend.slice(start,next);
 assert.ok(start>=0&&next>start);
 for(const key of ["setSearchOpen(false)","setSearchText('')","setActiveMatchId(null)",
 "setReplyJourney127(null)","setDayBrowseOpen141(false)"])
  assert.ok(block.includes(key),key);
});
test('v267 private send preserves keyboard, optimistic bubble and latest-follow logic',()=>{
 assert.ok(!dmSend.includes('Keyboard.dismiss()'));
 assert.ok(!dmSend.includes('replyComposerRef183.current?.blur()'));
 assert.ok(dmSend.includes('followLatest.current=true;setAtBottom(true);setNewIncoming137(0);'));
 assert.ok(dmSend.includes('setPendingDirect131(rows=>[...rows,optimistic131].slice(-20));'));
 assert.ok(direct.includes('if(!searchOpen&&followLatest.current)scroll.current?.scrollToEnd({animated:false});'));
});
test('v267 private reply and encrypted drafts retain acknowledged-send safeguards',()=>{
 assert.ok(dmSend.includes('chatDraftVault106.captureSend252('));
 assert.ok(dmSend.includes('isActiveDirectSend167('));
 assert.ok(dmSend.includes('directDraftMayClear251('));
 assert.ok(dmSend.includes('if(latestReplyId130.current===replyId)setReplyTo(null);'));
});
test('v267 Send never alters background search when validation fails',()=>{
 assert.ok(groupSend.indexOf('!isForeground||')<
  groupSend.indexOf('closeSearch();'));
 assert.ok(dmSend.indexOf('sendLock.current||!isForeground)return;')<
  dmSend.indexOf('setSearchOpen(false);'));
});
test('v267 both screens retain manual user scroll and keyboard-safe follow behavior',()=>{
 assert.ok(group.includes('onScrollBeginDrag={()=>{\n        cancelGroupSearchJump145();'));
 assert.ok(direct.includes('onScrollBeginDrag={()=>{\n        // A manual scroll takes precedence'));
 assert.ok(group.includes('if(shouldFollowComposer135(searchOpen,nearBottom.current))'));
 assert.ok(direct.includes('if(follow&&shouldFollowComposer135(searchOpen,followLatest.current))'));
});
test('v267 source and both chat screens parse cleanly with TypeScript',()=>{
 for(const [path,src] of [
  ['ChatScreen.tsx',group],['DirectChatPanel.tsx',direct],
 ]){
  const ast=ts.createSourceFile(path,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
