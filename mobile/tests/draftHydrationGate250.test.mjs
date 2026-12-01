import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleScopedDraft205,scopedDraftStatus205} from '../scopedChatDraft205.ts';
import {nextDraftEditorEpoch249} from '../draftEditorEpoch249.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const hook=read('../useChatDraft.ts'),source=read('../scopedChatDraft205.ts');
const chat=read('../ChatScreen.tsx'),direct=read('../DirectChatPanel.tsx');
const A='account|group|A',B='account|group|B';

test('v250 loading encrypted draft is unready',()=>{
 assert.deepEqual(scopedDraftStatus205(A,{scope:A,revision:0,ready:false,error:false},0),
  {ready:false,error:false});
});
test('v250 hydration completes only for matching editor epoch',()=>{
 assert.deepEqual(scopedDraftStatus205(A,{scope:A,revision:2,ready:true,error:false},2),
  {ready:true,error:false});
 assert.deepEqual(scopedDraftStatus205(A,{scope:A,revision:2,ready:true,error:false},1),
  {ready:false,error:false});
});
test('v250 A B A cannot reuse stale ready status from first visit',()=>{
 const current=nextDraftEditorEpoch249(nextDraftEditorEpoch249({scope:A,revision:0},B),A);
 assert.equal(scopedDraftStatus205(A,{scope:A,revision:0,ready:true,error:false},current.revision).ready,false);
});
test('v250 A B A cannot reveal stale saved text before new hydration',()=>{
 const stale={scope:A,revision:0,value:'unsent private text'};
 assert.equal(visibleScopedDraft205(A,stale,2),'');
 assert.equal(visibleScopedDraft205(A,{...stale,revision:2},2),'unsent private text');
});
test('v250 backward compatibility with existing v205 helper callers',()=>{
 assert.equal(visibleScopedDraft205(A,{scope:A,value:'hello'}),'hello');
 assert.deepEqual(scopedDraftStatus205(A,{scope:A,ready:true,error:false}),{ready:true,error:false});
});
test('v250 errors are specific to current editor lifetime',()=>{
 const error={scope:A,revision:1,ready:false,error:true};
 assert.deepEqual(scopedDraftStatus205(A,error,1),{ready:false,error:true});
 assert.deepEqual(scopedDraftStatus205(A,error,2),{ready:false,error:false});
});
test('v250 hook cannot save until draft loads successfully',()=>{
 assert.ok(hook.includes('!draftReady70||draftLoadError70)return;'));
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
});
test('v250 hook holds the editor revision during successful hydration',()=>{
 assert.ok(hook.includes('visibleScopedDraft205(scope,draftValue205,editorRevision249)'));
 assert.ok(hook.includes('scopedDraftStatus205(scope,loadStatus205,editorRevision249)'));
 assert.ok(hook.includes('previous.scope===scope&&previous.revision===editorRevision249'));
 assert.ok(hook.includes('setLocalDraft({scope,revision:editorRevision249,value})'));
});
test('v250 errors preserve private draft and permit explicit reload',()=>{
 assert.ok(hook.includes('if(scopeOwner205.current!==scope||!editorCurrent249()||'));
 assert.ok(hook.includes('!draftLoadError70||draftReady70)return;'));
 assert.ok(hook.includes('setRetryCount250(value=>value+1)'));
 assert.ok(!hook.includes('AsyncStorage'));
});
test('v250 same vault stays encrypted and scoped to account and thread',()=>{
 assert.ok(hook.includes("import {chatDraftVault106} from './chatDraftVault106';"));
 assert.ok(hook.includes('drafts.load(accountId,kind,threadId)'));
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
});

test('v250 encrypted loading makes failed group bubbles Copy-only until hydrated',()=>{
 assert.ok(chat.includes("draftReady250&&!draftError250?draft:'Secure draft not loaded'"));
 assert.ok(chat.includes("?latestGroupDraft243.current:'Secure draft not loaded'"));
});
test('v250 private failed message Restore stays disabled until secure hydration',()=>{
 assert.ok(direct.includes('disabled={!canRestore272}'));
 assert.match(direct,/const canRestore272=canRestoreFailedDraft272\(\{\s*draft,draftReady:draftReady70,draftError:!!draftLoadError70,\s*editing:!!editingMessage,sending:sending\|\|mutating,/);
 assert.match(direct,/if\(!canRestoreFailedDraft272\(\{\s*draft:latestDraft130\.current,draftReady:draftReady70,\s*draftError:!!draftLoadError70,editing:!!editingMessage,/);
 const guard=read('../failedDraftRestore272.ts');
 assert.ok(guard.includes('draftReady'));assert.ok(guard.includes('draftError'));
});
test('v250 helper and hook retain valid TypeScript syntax',()=>{
 for(const [name,s] of [['scopedChatDraft205.ts',source],['useChatDraft.ts',hook]]){
 const ast=ts.createSourceFile(name,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
