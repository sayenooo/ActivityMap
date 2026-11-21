import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {isActiveDirectSend167} from '../privateSendScope167.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../privateSendScope167.ts');
const screen=read('../DirectChatPanel.tsx');
const a={scope:'userA|friendA|tokenA',localId:'local-direct-1'};
const b={scope:'userA|friendB|tokenA',localId:'local-direct-2'};
const current=(owner=a,scope=a.scope,id=a.localId)=>
  isActiveDirectSend167(owner,scope,id);
const start=screen.indexOf('  async function send(){');
const end=screen.indexOf('  async function editOwnMessage(){',start);
const send=screen.slice(start,end);
const success=send.slice(send.indexOf('      if(!validDirectMessage(saved))'),
  send.indexOf('    }catch(reason){'));
const failed=send.slice(send.indexOf('    }catch(reason){'),
  send.indexOf('    }finally{'));
const finished=send.slice(send.indexOf('    }finally{'));

test('v167 exactly active request owns its local send completion',()=>{
 assert.equal(current(),true);
});
test('v167 current request still owns after object copy',()=>{
 assert.equal(current({...a}),true);
});
test('v167 switching friend cannot own previous completion',()=>{
 assert.equal(current(a,b.scope,a.localId),false);
});
test('v167 switching account cannot own previous completion',()=>{
 assert.equal(current(a,'userB|friendA|tokenA',a.localId),false);
});
test('v167 rotating authentication token isolates old response',()=>{
 assert.equal(current(a,'userA|friendA|tokenB',a.localId),false);
});
test('v167 new request in same chat cannot be completed by old ID',()=>{
 assert.equal(current(a,a.scope,'local-direct-2'),false);
});
test('v167 previous request cannot complete the latest request',()=>{
 assert.equal(current(b,b.scope,'local-direct-1'),false);
});
test('v167 local ID collision in two conversations cannot transfer ownership',()=>{
 assert.equal(current({scope:b.scope,localId:a.localId},a.scope,a.localId),false);
});
test('v167 unrelated active request never unlocks new message',()=>{
 assert.equal(current(b,a.scope,b.localId),false);
});
test('v167 missing owner always fails closed',()=>{
 // Call production directly: a default parameter would replace undefined.
 assert.equal(isActiveDirectSend167(null,a.scope,a.localId),false);
 assert.equal(isActiveDirectSend167(undefined,a.scope,a.localId),false);
});
test('v167 malformed request scope fails closed',()=>{
 for(const scope of ['',null,undefined,false,0,{}])
  assert.equal(isActiveDirectSend167(a,scope,a.localId),false,String(scope));
});
test('v167 malformed or fabricated local IDs cannot take ownership',()=>{
 for(const id of ['',null,undefined,123,{},'server-id','local-direct-not-mine'])
  assert.equal(isActiveDirectSend167(a,a.scope,id),false,String(id));
});
test('v167 empty owner scope cannot claim any completion',()=>{
 assert.equal(current({scope:'',localId:a.localId},'',a.localId),false);
});
test('v167 exact recognized local ID prefix is required',()=>{
 assert.equal(current({scope:a.scope,localId:'foreign-1'},a.scope,'foreign-1'),false);
});
test('v167 no side effects and no mutation of owner input',()=>{
 const owner=Object.freeze({...a});
 assert.equal(current(owner),true);
 assert.deepEqual(owner,a);
});
test('v167 helper has no network, storage, timer or React dependencies',()=>{
 for(const term of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setTimeout(', 'useEffect(', 'setState('])
  assert.equal(source.includes(term),false,term);
});
test('v167 request owner stores authenticated peer/account/token and local ID',()=>{
 assert.ok(screen.includes("const directScope156=userId+'|'+peerId+'|'+token;"));
 assert.ok(screen.includes('sendOwner167.current={scope:directScope156,localId:localId131};'));
});
test('v167 send owner ref is component-local not global persistent storage',()=>{
 assert.ok(screen.includes('const sendOwner167=useRef<DirectSendOwner167|null>(null);'));
 assert.ok(screen.includes("import {isActiveDirectSend167} from './privateSendScope167';"));
});
test('v167 switching to another chat clears old send lock and spinner',()=>{
 assert.ok(screen.includes('if(sendOwner167.current&&sendOwner167.current.scope!==directScope156){'));
 assert.ok(screen.includes('sendOwner167.current=null;'));
 assert.ok(screen.includes('sendLock.current=false;'));
 assert.ok(screen.includes('setSending(false);'));
});
test('v167 scope change also unhides current chat input',()=>{
 const scopeResetStart=screen.indexOf('if(sendOwner167.current&&');
 const effect=screen.slice(scopeResetStart,screen.indexOf('},[directScope156]);',scopeResetStart));
 assert.ok(effect.includes('setHiddenSubmittedDraft131(null);'));
});
test('v167 scope switch check cannot be delayed until API completion',()=>{
 const scopeResetStart=screen.indexOf('if(sendOwner167.current&&');
 const effect=screen.slice(scopeResetStart,screen.indexOf('},[directScope156]);',scopeResetStart));
 assert.ok(effect.includes('sendLock.current=false;'));
 assert.ok(screen.indexOf('},[directScope156]);',scopeResetStart)<sendStartLocation());
});
function sendStartLocation(){return screen.indexOf('  async function send(){');}
test('v167 committed layout scope tracking closes the gap before passive effects',()=>{
 assert.ok(screen.includes('const latestDirectScope167=useRef(directScope156);'));
 assert.ok(screen.includes('React.useLayoutEffect(()=>{'));
 assert.ok(screen.includes('latestDirectScope167.current=directScope156;'));
 assert.ok(screen.indexOf('React.useLayoutEffect(()=>{')<
  screen.indexOf('  useEffect(()=>{\n    // Switching friend/account/session'));
});
test('v167 aborted renders do not publish an uncommitted request scope',()=>{
 const first=screen.indexOf('const latestDirectScope167=useRef(directScope156);');
 const second=screen.indexOf('  useEffect(()=>{\n    // Switching friend/account/session',first);
 const segment=screen.slice(first,second);
 assert.ok(segment.includes('React.useLayoutEffect(()=>{'));
 assert.ok(!segment.includes('  latestDirectScope167.current=directScope156;\n  useEffect('));
});
test('v167 successful POST also checks the latest rendered session scope',()=>{
 assert.ok(success.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(success.indexOf('latestDirectScope167.current!==directScope156')<
  success.indexOf('setMessages(old=>mergeDirectMessages(old,[saved]))'));
});
test('v167 failure handler checks current render before writing any errors',()=>{
 assert.ok(failed.includes('latestDirectScope167.current===directScope156'));
 assert.ok(failed.indexOf('latestDirectScope167.current===directScope156')<
  failed.indexOf('setError(reason instanceof Error?reason.message'));
});
test('v167 old finally callback cannot clear input during a newly rendered chat',()=>{
 assert.ok(finished.includes('latestDirectScope167.current===directScope156'));
 assert.ok(finished.indexOf('latestDirectScope167.current===directScope156')<
  finished.indexOf('setHiddenSubmittedDraft131(null);'));
});
test('v167 stale successful response cannot update verified message history',()=>{
 const guard=success.indexOf('!isActiveDirectSend167(sendOwner167.current,directScope156,localId131)');
 assert.ok(guard>=0);
 assert.ok(guard<success.indexOf('setMessages(old=>mergeDirectMessages(old,[saved]))'));
});
test('v167 stale successful response cannot mark new outbox sent',()=>{
 assert.ok(success.indexOf('!isActiveDirectSend167(sendOwner167.current,directScope156,localId131)')<
  success.indexOf("setPendingDirect131(rows=>markDirectOutbox131(rows,localId131,'sent',saved.id))"));
});
test('v167 old network error cannot mark new conversation failed',()=>{
 assert.ok(failed.includes('if(current===instance.current&&'));
 assert.ok(failed.includes('isActiveDirectSend167(sendOwner167.current,directScope156,localId131)'));
 assert.ok(failed.indexOf('isActiveDirectSend167(')<
  failed.indexOf("markDirectOutbox131(rows,localId131,'failed')"));
});
test('v167 old network error cannot replace new chat error banner',()=>{
 assert.ok(failed.indexOf('isActiveDirectSend167(')<
  failed.indexOf('setError(reason instanceof Error?reason.message'));
});
test('v167 previous request cannot clear new chat hidden draft on finally',()=>{
 assert.ok(finished.indexOf('if(latestDirectScope167.current===directScope156&&')<
  finished.indexOf('setHiddenSubmittedDraft131(null);'));
});
test('v167 previous request cannot unlock newer send on finally',()=>{
 assert.ok(finished.indexOf('if(latestDirectScope167.current===directScope156&&')<
  finished.indexOf('sendLock.current=false;'));
});
test('v167 only exact request can release its spinner',()=>{
 assert.ok(finished.includes('sendOwner167.current=null;'));
 assert.ok(finished.includes('setSending(false);'));
});
test('v167 existing send duplicate lock remains and optimistic outbox stays bounded',()=>{
 assert.ok(send.includes('sendLock.current||!isForeground)return;'));
 assert.ok(send.includes('sendLock.current=true;setSending(true);'));
 assert.ok(send.includes('setPendingDirect131(rows=>[...rows,optimistic131].slice(-20))'));
});
test('v167 preserving newer typing remains gated to real successful current request',()=>{
 assert.ok(success.includes('shouldClearConfirmedDraft130(submittedDraft130,latestDraft130.current)'));
 assert.ok(success.includes("setDraft('');"));
});
test('v167 original request uses existing authenticated DM API and reply payload',()=>{
 assert.ok(send.includes('/me/direct-messages/${encodeURIComponent(peerId)}'));
 assert.ok(send.includes('replyId?{content,reply_to_id:replyId}:{content}'));
});
test('v167 v165 unavailable Reply guard is still before sending lock',()=>{
 assert.ok(send.indexOf('if(replyId&&directVisibleIndex156(messages,replyId)<0){')<
  send.indexOf('sendLock.current=true;'));
});
test('v167 no changes to direct message virtualized history',()=>{
 assert.ok(screen.includes('renderItem={renderDirectMessage161}'));
 assert.ok(screen.includes('ListFooterComponent={<'));
});
test('v167 old duplicate sending remains blocked while same owner still active',()=>{
 assert.ok(send.includes('sendLock.current||!isForeground)return;'));
 assert.ok(send.includes('sendOwner167.current={scope:directScope156,localId:localId131};'));
});
test('v167 helper and screen parse as TypeScript and JSX',()=>{
 for(const [name,text,kind] of [
  ['privateSendScope167.ts',source,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX]
 ]){
  const file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
 }
});
