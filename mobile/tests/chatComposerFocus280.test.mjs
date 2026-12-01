import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {composerFocusOwnsJump280} from '../chatComposerFocus280.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatComposerFocus280.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const owns=(rendered,committed,foreground=true,committedForeground=true)=>
  composerFocusOwnsJump280(rendered,committed,foreground,committedForeground);

test('v280 focused composer may cancel old jumps in exact committed session',()=>{
 assert.equal(owns('account|peer|token','account|peer|token'),true);
});
test('v280 account or peer switch rejects stale native focus callback',()=>{
 assert.equal(owns('alice|p|token','bob|p|token'),false);
 assert.equal(owns('alice|p|token','alice|q|token'),false);
});
test('v280 token refresh rejects focus from old JWT session',()=>{
 assert.equal(owns('u|p|token-a','u|p|token-b'),false);
});
test('v280 backgrounded render cannot cancel a fresh navigation',()=>{
 assert.equal(owns('u|p|t','u|p|t',false,true),false);
});
test('v280 committed background state rejects an old foreground callback',()=>{
 assert.equal(owns('u|p|t','u|p|t',true,false),false);
});
test('v280 missing and malformed scope fails closed',()=>{
 for(const bad of ['',null,undefined,42,{},[],false])
  assert.equal(owns(bad,'u|p|t'),false);
});
test('v280 malformed current scope fails closed',()=>{
 for(const bad of ['',null,undefined,42,{},[],false])
  assert.equal(owns('u|p|t',bad),false);
});
test('v280 requires exact boolean true for both foreground signals',()=>{
 for(const flag of ['true',1,{},[],null,undefined])
  assert.equal(composerFocusOwnsJump280('u|p|t','u|p|t',flag,true),false);
 for(const flag of ['true',1,{},[],null,undefined])
  assert.equal(composerFocusOwnsJump280('u|p|t','u|p|t',true,flag),false);
});
test('v280 substring matches never authenticate a focus callback',()=>{
 assert.equal(owns('u|p|t','u|p|token-more'),false);
 assert.equal(owns('u|p|t-more','u|p|t'),false);
});
test('v280 helper is pure; no network or message persistence',()=>{
 for(const bad of ['api(', 'fetch(', 'Clipboard.', 'SecureStore', 'AsyncStorage',
  'setDraft(', 'onSend(', 'console.', 'scrollToEnd(', 'scrollToIndex(', 'Keyboard.dismiss('])
  assert.ok(!helper.includes(bad),bad);
});
test('v280 Direct focus uses committed auth and foreground scope',()=>{
 assert.ok(direct.includes("import {composerFocusOwnsJump280} from './chatComposerFocus280';"));
 assert.ok(direct.includes('const committedDirectFocus280=useRef({scope:directScope156,foreground:isForeground});'));
 assert.ok(direct.includes("committedDirectFocus280.current={scope:'',foreground:false};"));
 assert.ok(direct.includes('composerFocusOwnsJump280(directScope156,committedDirectFocus280.current.scope,'));
});
test('v280 Direct both regular composer and Edit cancel old jump when focused',()=>{
 const fn=direct.slice(direct.indexOf('function handleDirectComposerFocus280('),
  direct.indexOf('  // v274: old rendered outbox actions'));
 assert.ok(fn.includes('cancelPendingVirtualJump159();'));
 assert.ok(fn.includes('setInputFocused135(true);'));
 assert.ok(direct.includes('onFocus={()=>handleDirectComposerFocus280(false)}'));
 assert.ok(direct.includes('onFocus={()=>handleDirectComposerFocus280(true)}'));
});
test('v280 Direct preserves searches and does not change current draft/Reply on focus',()=>{
 const start=direct.indexOf('function handleDirectComposerFocus280(');
 const end=direct.indexOf('  // v274: old rendered outbox actions',start);
 const fn=direct.slice(start,end);
 for(const forbidden of ['setDraft(', 'setReplyTo(', 'setSearchOpen(', 'setSearchText(',
  'setEditingMessage(', 'Keyboard.dismiss(', 'setAtBottom(true)'])
  assert.ok(!fn.includes(forbidden),forbidden);
 assert.ok(fn.includes('if(follow&&shouldFollowComposer135(searchOpen,followLatest.current))'));
});
test('v280 Group checks both current send and mutation epochs before cancelling',()=>{
 assert.ok(group.includes("import {composerFocusOwnsJump280} from './chatComposerFocus280';"));
 assert.ok(group.includes('const committedGroupFocus280=useRef({scope:mutationScope207,foreground:isForeground});'));
 const begin=group.indexOf('function handleGroupComposerFocus280(');
 const end=group.indexOf('  function jumpToLatest() {',begin);
 const fn=group.slice(begin,end);
 assert.ok(fn.includes('composerFocusOwnsJump280(mutationScope207,committedGroupFocus280.current.scope,'));
 assert.ok(fn.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(fn.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(fn.indexOf('currentGroupSend202(')<fn.indexOf('cancelGroupSearchJump145()'));
});
test('v280 Group Edit and ordinary input focus cancel both search and Reply jumps',()=>{
 const start=group.indexOf('function handleGroupComposerFocus280(');
 const end=group.indexOf('  function jumpToLatest() {',start);
 const fn=group.slice(start,end);
 assert.ok(fn.includes('cancelGroupSearchJump145();'));
 assert.ok(fn.includes('cancelGroupReplyJump266();'));
 assert.ok(group.includes('onFocus={()=>handleGroupComposerFocus280(false)}'));
 assert.ok(group.includes('onFocus={()=>handleGroupComposerFocus280(true)}'));
});
test('v280 Group preserves message selection, search and draft during focus',()=>{
 const start=group.indexOf('function handleGroupComposerFocus280(');
 const end=group.indexOf('  function jumpToLatest() {',start);
 const fn=group.slice(start,end);
 for(const forbidden of ['setReplyTo(', 'closeSearch(', 'setSearchQuery(',
  'onDraftChange(', 'changeGroupDraft243(', 'jumpToLatest(', 'Keyboard.dismiss('])
  assert.ok(!fn.includes(forbidden),forbidden);
 assert.ok(fn.includes('if(shouldFollowComposer135(searchOpen,nearBottom.current))'));
});
test('v280 manual drag and explicit Latest continue to cancel queued navigation',()=>{
 assert.ok(direct.includes('onScrollBeginDrag={()=>{'));
 assert.ok(direct.includes('pendingVirtualJump156.current=null;'));
 assert.ok(group.includes('onScrollBeginDrag={()=>{'));
 assert.ok(group.includes('cancelGroupSearchJump145();'));
 assert.ok(group.includes('cancelGroupReplyJump266();'));
});
test('v280 current React Native source and helper parse cleanly',()=>{
 for(const [name,source,kind] of [
  ['chatComposerFocus280.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
