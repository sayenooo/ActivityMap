import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
  applyLoadedDraft205,scopedDraftStatus205,visibleScopedDraft205,
} from '../scopedChatDraft205.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../scopedChatDraft205.ts');
const hook=read('../useChatDraft.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const joined=read('../JoinedChatPanel.tsx');
const A='account-a|group|activity-a';
const B='account-a|group|activity-b';
const C='account-b|group|activity-a';

test('v205 a draft from group A is invisible on first render of group B',()=>{
 const old={scope:A,value:'private message for A'};
 assert.equal(visibleScopedDraft205(A,old),'private message for A');
 assert.equal(visibleScopedDraft205(B,old),'');
 assert.equal(visibleScopedDraft205(C,old),'');
});

test('v205 account switch must never reveal a previous private draft',()=>{
 const old={scope:'account-a|private|friend-one',value:'personal secret'};
 assert.equal(visibleScopedDraft205('account-b|private|friend-one',old),'');
 assert.equal(visibleScopedDraft205('account-a|private|friend-two',old),'');
});

test('v205 secure draft loading state cannot appear ready under another scope',()=>{
 const oldStatus={scope:A,ready:true,error:false};
 assert.deepEqual(scopedDraftStatus205(A,oldStatus),{ready:true,error:false});
 assert.deepEqual(scopedDraftStatus205(B,oldStatus),{ready:false,error:false});
 assert.deepEqual(scopedDraftStatus205(C,oldStatus),{ready:false,error:false});
});

test('v205 storage errors are visible only in their own thread',()=>{
 const failure={scope:A,ready:false,error:true};
 assert.deepEqual(scopedDraftStatus205(A,failure),{ready:false,error:true});
 assert.deepEqual(scopedDraftStatus205(B,failure),{ready:false,error:false});
});

test('v205 delayed loads never overwrite new typing, navigation or unmounted screens',()=>{
 assert.equal(applyLoadedDraft205(true,A,A,false),true);
 assert.equal(applyLoadedDraft205(true,A,A,true),false,'person already typed');
 assert.equal(applyLoadedDraft205(true,A,B,false),false,'changed chat');
 assert.equal(applyLoadedDraft205(true,A,C,false),false,'changed account');
 assert.equal(applyLoadedDraft205(false,A,A,false),false,'component unmounted');
});

test('v205 hook never exposes stale text or stale ready/error in a new thread',()=>{
 for(const token of [
   'const scope=[accountId,kind,threadId].join(\'|\');',
   'const draft=visibleScopedDraft205(scope,draftValue205,editorRevision249);',
   'scopedDraftStatus205(scope,loadStatus205,editorRevision249)',
   'scopeOwner205.current=scope;',
   'if(touched.current.scope!==scope)touched.current={scope,dirty:false};',
   'previous.scope===scope&&previous.revision===editorRevision249',
   'touched.current.scope===scope&&touched.current.dirty',
   'applyLoadedDraft205(active,scope,scopeOwner205.current,',
   'if(scopeOwner205.current!==scope||!editorCurrent249()||',
 ])assert.ok(hook.includes(token),token);
});

test('v205 existing encrypted per-conversation persistence is not replaced or weakened',()=>{
 assert.ok(hook.includes("import {chatDraftVault106} from './chatDraftVault106';"));
 assert.ok(hook.includes('drafts.load(accountId,kind,threadId)'));
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('api('));
 assert.ok(!helper.includes('SecureStore'));
 assert.ok(!hook.includes('AsyncStorage'));
});

test('v205 all chat surfaces still use the same scoped draft hook',()=>{
 assert.ok(read('../App.tsx').includes("useChatDraft(userId ?? '', 'group', selected?.id ?? '')"));
 assert.ok(joined.includes("useChatDraft(userId, 'group', activity.id)"));
 assert.ok(direct.includes("useChatDraft(userId,'private',peer.user_id)"));
 assert.ok(group.includes('value={composerValue243}'));
 assert.ok(hook.includes('if(scopeOwner205.current!==scope||!editorCurrent249()||'));
});

test('v205 relevant TypeScript/TSX files retain valid syntax',()=>{
 for(const [name,source,kind] of [
   ['scopedChatDraft205.ts',helper,ts.ScriptKind.TS],
   ['useChatDraft.ts',hook,ts.ScriptKind.TS],
   ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]) {
   const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(d=>
     ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
