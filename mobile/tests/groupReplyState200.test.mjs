import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupReplyState200} from '../groupReplyState200.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../groupReplyState200.ts');
const group=read('../ChatScreen.tsx');
const message=(id,extra={})=>({id,sender_id:'member',content:'hello',sent_at:'2026-11-22T11:00:00Z',...extra});

test('v200 no selected reply leaves ordinary group sending available',()=>{
 assert.deepEqual(groupReplyState200(null,[message('one')]),{status:'none',target:null});
 assert.deepEqual(groupReplyState200(undefined,[]),{status:'none',target:null});
});

test('v200 only a current server-confirmed same-group message can be replied to',()=>{
 const server=message('confirmed',{content:'fresh server text'});
 assert.deepEqual(groupReplyState200(message('confirmed',{content:'stale quote'}),[server]),
  {status:'ready',target:server});
});

test('v200 original removed or deleted while composing is unavailable',()=>{
 const original=message('confirmed');
 assert.deepEqual(groupReplyState200(original,[]),
  {status:'unavailable',target:null});
 assert.deepEqual(groupReplyState200(original,[message('confirmed',{deleted_at:'2026-11-22T11:01:00Z'})]),
  {status:'unavailable',target:null});
 assert.deepEqual(groupReplyState200(original,[message('another')]),
  {status:'unavailable',target:null});
});

test('v200 optimistic local IDs, malformed target and invalid member are never accepted',()=>{
 for(const id of ['local-1','','x'.repeat(129),{},123]){
  assert.equal(groupReplyState200({id},[message(id)]).status,'unavailable');
 }
 assert.equal(groupReplyState200(message('x'),[message('x',{sender_id:''})]).status,'unavailable');
 assert.equal(groupReplyState200(message('x'),null).status,'unavailable');
});

test('v200 safe target lookup is read-only and cannot alter message content',()=>{
 const selected=message('id',{content:'draft original'});
 const current=message('id',{content:'server changed'});
 const rows=[current];
 const before=JSON.stringify(rows);
 const result=groupReplyState200(selected,rows);
 assert.strictEqual(result.target,current);
 assert.equal(JSON.stringify(rows),before);
 assert.equal(selected.content,'draft original');
});

test('v200 send is guarded, reply warning is explicit and typed text remains intact',()=>{
 for(const key of [
   "import {groupReplyState200} from './groupReplyState200';",
   "const replyState200=useMemo(()=>groupReplyState200(replyTo,messages),[replyTo,messages]);",
   "const replyUnavailable200=replyState200.status==='unavailable';",
   "if (!draftReady250||draftError250||busy || !writable || !userId || replyUnavailable200 ||",
   "disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}",
   'Original message is no longer available. Cancel this reply to send.',
   'onPress={() => setReplyTo(null)}',
   'onDraftChange',
   "const replyToId = replyTo?.id;",
 ])assert.ok(group.includes(key),key);
});

test('v200 account/group switch resets outbox and Reply without destroying caller draft',()=>{
 assert.ok(group.includes("useEffect(()=>{\n    draftIntentEpoch244.current+=1;\n    hiddenDraftIntentEpoch244.current=null;\n    submitGuard.current=null;\n    setHiddenSubmittedDraft243(null);\n    setReplyTo(null);\n    setOutbox([]);\n  },[activityId,userId,authToken]);"));
 assert.ok(!source.includes('api('));
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('AsyncStorage'));
 assert.ok(!source.includes('onSend('));
});

test('v200 helper and group screen parse without TypeScript syntax diagnostics',()=>{
 for(const [name,body,kind] of [
  ['groupReplyState200.ts',source,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
