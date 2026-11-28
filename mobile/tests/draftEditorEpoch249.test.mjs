import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextDraftEditorEpoch249 as next,currentDraftEditor249 as can}
  from '../draftEditorEpoch249.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const hook=read('../useChatDraft.ts');
const helper=read('../draftEditorEpoch249.ts');
const vault=read('../chatDraftVault106.ts');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');
const direct=read('../DirectChatPanel.tsx');
const A={scope:'account|group|A',revision:0};

test('v249 editor keeps identity when scope is unchanged',()=>{
 assert.strictEqual(next(A,A.scope),A);
});
test('v249 active latest callback may save its own draft',()=>{
 assert.equal(can(A,A.scope,0,true),true);
});
test('v249 A to B rejects the previous A setter',()=>{
 const B=next(A,'account|group|B');
 assert.equal(can(B,A.scope,0,true),false);
 assert.equal(can(B,B.scope,1,true),true);
});
test('v249 A to B to A rejects the original A callback with same scope',()=>{
 const revisited=next(next(A,'account|group|B'),A.scope);
 assert.equal(can(revisited,A.scope,0,true),false);
 assert.equal(can(revisited,A.scope,2,true),true);
});
test('v249 unmount rejects a setter even when ID matches',()=>{
 assert.equal(can(A,A.scope,0,false),false);
});
test('v249 newly mounted editor has its own active lifetime',()=>{
 const fresh={scope:A.scope,revision:0};
 assert.equal(can(fresh,fresh.scope,0,true),true);
});
test('v249 switching account and private/group kind rejects stale closures',()=>{
 for(const scope of ['different|group|A','account|private|A','account|group|B'])
  assert.equal(can(A,scope,0,true),false);
});
test('v249 invalid epoch cannot write',()=>{
 for(const value of [-1,0.5,NaN,Infinity,undefined,null,'0']){
  assert.equal(can(A,A.scope,value,true),false);
  assert.equal(can({...A,revision:value},A.scope,0,true),false);
 }
});
test('v249 each scope transition advances editor revision',()=>{
 let state=A;
 for(const scope of ['account|group|B','account|group|A','account|private|A'])
   state=next(state,scope);
 assert.equal(state.revision,3);
});
test('v249 stale SecureStore load cannot be accepted after revisiting A',()=>{
 const current=next(next(A,'account|group|B'),A.scope);
 assert.equal(can(current,A.scope,0,true),false);
});
test('v249 helper retains only scope and epoch, never private draft content',()=>{
 assert.deepEqual(Object.keys(next(A,'account|group|B')).sort(),['revision','scope']);
 const executable=helper.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
 assert.ok(!executable.includes('SecureStore'));
 assert.ok(!executable.includes('getItemAsync'));
 assert.ok(!executable.includes('setItemAsync'));
 assert.ok(!helper.includes('onDraftChange'));
});
test('v249 hook snapshots a revision during render before generating callbacks',()=>{
 assert.ok(hook.includes('const editorOwner249=useRef<DraftEditorEpoch249>({scope,revision:0});'));
 assert.ok(hook.includes('editorOwner249.current=nextDraftEditorEpoch249(editorOwner249.current,scope);'));
 assert.ok(hook.includes('const editorRevision249=editorOwner249.current.revision;'));
 assert.ok(hook.includes('editorOwner249.current,scope,editorRevision249,mounted249.current'));
});
test('v249 hook rejects late callbacks after a screen unmount',()=>{
 assert.ok(hook.includes('const mounted249=useRef(true);'));
 assert.ok(hook.includes('return ()=>{mounted249.current=false;};'));
 assert.ok(hook.includes('mounted249.current=true;'));
 assert.ok(hook.includes('if(scopeOwner205.current!==scope||!editorCurrent249()||'));
});
test('v249 late encrypted loading and error states are epoch-bound',()=>{
 assert.ok(hook.includes('if(editorCurrent249()&&applyLoadedDraft205('));
 assert.ok(hook.includes('if(active&&editorCurrent249()&&scopeOwner205.current===scope)'));
 assert.equal((hook.match(/if\(active&&editorCurrent249\(\)&&scopeOwner205.current===scope\)/g)||[]).length,2);
});
test('v249 authorized editors still persist drafts in the shared encrypted vault',()=>{
 assert.ok(hook.includes("import {chatDraftVault106} from './chatDraftVault106';"));
 assert.ok(hook.includes('drafts.load(accountId,kind,threadId)'));
 assert.ok(hook.includes('drafts.save(accountId,kind,threadId,value)'));
 assert.ok(vault.includes('new ChatDraftStore(SecureStore)'));
});
test('v249 Explore, My Events and direct messages use the same scoped hook',()=>{
 assert.ok(app.includes("useChatDraft(userId ?? '', 'group', selected?.id ?? '')"));
 assert.ok(joined.includes("useChatDraft(userId, 'group', activity.id)"));
 assert.ok(direct.includes("useChatDraft(userId,'private',peer.user_id)"));
});
test('v249 preserves user input after authorized scope transition and does not send network requests',()=>{
 assert.ok(hook.includes("setLocalDraft({scope,revision:editorRevision249,value});"));
 for(const bad of ['fetch(', 'axios(', 'AsyncStorage'])
  assert.ok(!helper.includes(bad)&&!hook.includes(bad));
});
test('v249 edited pure helper, hook and group UI are valid TS/TSX',()=>{
 for(const [name,code,kind] of [
  ['draftEditorEpoch249.ts',helper,ts.ScriptKind.TS],
  ['useChatDraft.ts',hook,ts.ScriptKind.TS],
  ['ChatScreen.tsx',read('../ChatScreen.tsx'),ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
