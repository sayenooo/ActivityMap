import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {visibleGroupReply217} from '../groupReplyScope217.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';
import {groupReplyState200} from '../groupReplyState200.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const helper=read('../groupReplyScope217.ts');
const setup=screen.slice(screen.indexOf('const replyRevision217='),
  screen.indexOf('useEffect(()=>()=>{mutationOwner207.current='));
const send=screen.slice(screen.indexOf('function sendSelectedReply()'),
  screen.indexOf('async function reactToMessage('));
const msg={id:'verified',sender_id:'person',content:'Private quote',sent_at:'2026-11-22T12:00:00Z'};
const a={scope:'A|user|jwt',revision:0};
const b=nextGroupSendOwner202(a,'B|user|jwt');
const back=nextGroupSendOwner202(b,a.scope);

test('v217 no reply selected means ordinary sending is available',()=>{
 assert.equal(visibleGroupReply217({revision:0,message:null},0),null);
 assert.equal(groupReplyState200(null,[msg]).status,'none');
});
test('v217 currently selected reply stays visible in its own group',()=>{
 assert.strictEqual(visibleGroupReply217({revision:a.revision,message:msg},a.revision),msg);
});
test('v217 first render of B masks A quote before effect cleanup',()=>{
 assert.equal(visibleGroupReply217({revision:a.revision,message:msg},b.revision),null);
});
test('v217 A-B-A cannot resurrect an earlier A quote',()=>{
 assert.equal(back.scope,a.scope);
 assert.equal(currentGroupSend202(a.revision,back),false);
 assert.equal(visibleGroupReply217({revision:a.revision,message:msg},back.revision),null);
});
test('v217 changing account or JWT invalidates old reply',()=>{
 for(const scope of ['A|other|jwt','A|user|newjwt']){
  const current=nextGroupSendOwner202(a,scope);
  assert.equal(visibleGroupReply217({revision:a.revision,message:msg},current.revision),null);
 }
});
test('v217 invalid revision fails closed',()=>{
 for(const revision of [-1,1.1,NaN,Infinity,undefined,null,'0']){
  assert.equal(visibleGroupReply217({revision:0,message:msg},revision),null);
 }
});
test('v217 current confirmed target still validated, never a stale copied quote',()=>{
 const updated={...msg,content:'Updated from server'};
 assert.strictEqual(groupReplyState200(msg,[updated]).target,updated);
 assert.equal(groupReplyState200(msg,[]).status,'unavailable');
});
test('v217 render-time selection derives from send owner, not unscoped state',()=>{
 assert.ok(setup.includes('const replyRevision217=sendOwner202.current.revision;'));
 assert.ok(setup.includes('const replyTo=visibleGroupReply217(replySelection217,replyRevision217);'));
 assert.ok(setup.includes('const [replySelection217,setReplySelection217]=useState<'));
 assert.ok(setup.includes('if(next!==null&&!original286)return;'));
 assert.ok(setup.includes('currentGroupReply286('));
 assert.ok(setup.includes('setReplySelection217({revision:replyRevision217,message:original286});'));
});
test('v217 an old callback cannot assign a Reply to newly opened B',()=>{
 assert.ok(setup.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(setup.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(setup.includes('(next!==null&&!isForeground)'));
});
test('v217 old session Send handlers are inert before optimistic clearing',()=>{
 const gate=send.indexOf('if (!isForeground||');
 const dispatch=send.indexOf('submitGuard.current = content;');
 assert.ok(gate>=0&&gate<dispatch);
 assert.ok(send.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(send.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(send.includes('const replyToId = replyTo?.id;'));
});
test('v217 ordinary Send, optimistic bubbles and durable drafts keep their previous path',()=>{
 assert.ok(send.includes('dispatchGroupSend204(()=>onSend(content, replyToId))'));
 assert.ok(send.includes("onDraftChange('')"));
 assert.ok(send.includes('setReplyTo(null)'));
 assert.ok(send.includes('ownerRevision202:startedRevision202'));
 assert.ok(screen.includes('const replyState200=useMemo(()=>groupReplyState200(replyTo,messages),[replyTo,messages]);'));
});
test('v217 swipe and long-press reply still work with the scoped setter',()=>{
 assert.ok(screen.includes('setReplyTo(item); setActionMessage(null);'));
 assert.ok(screen.includes("kind:'reply',scope:photoScope124,revision:menuRevision218,"));
 assert.ok(screen.includes('setReplyTo(original286);setActionMessage(null);'));
 assert.ok(screen.includes('onPress={() => setReplyTo(null)}'));
});
test('v217 no API, storage, identifier guessing or mutable global cache introduced',()=>{
 for(const bad of ['fetch(','api(','AsyncStorage','SecureStore','service_role','setInterval('])
  assert.ok(!helper.includes(bad),bad);
});
test('v217 standalone helper and group TSX parse as valid TypeScript syntax',()=>{
 for(const [name,code,kind] of [
  ['groupReplyScope217.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(x=>
    ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
