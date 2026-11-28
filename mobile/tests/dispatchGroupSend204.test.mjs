import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {dispatchGroupSend204} from '../dispatchGroupSend204.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../dispatchGroupSend204.ts');
const group=read('../ChatScreen.tsx');
const joined=read('../JoinedChatPanel.tsx');

test('v204 Send invokes the real POST in the same event turn, not a microtask',async()=>{
  let calls=0;
  const request=dispatchGroupSend204(()=>{
    calls++;
    return Promise.resolve({id:'confirmed'});
  });
  assert.equal(calls,1,'network request has already started before returning');
  assert.deepEqual(await request,{id:'confirmed'});
  assert.equal(calls,1);
});

test('v204 synchronous dispatch error becomes a rejected promise for failed-bubble handling',async()=>{
  let calls=0;
  const request=dispatchGroupSend204(()=>{
    calls++;
    throw new Error('offline');
  });
  assert.equal(calls,1);
  await assert.rejects(request,/offline/);
  assert.equal(calls,1,'no retry');
});

test('v204 rejected remote POST is not silently retried',async()=>{
  let calls=0;
  await assert.rejects(dispatchGroupSend204(()=>{
    calls++;
    return Promise.reject(new Error('connection timeout'));
  }),/timeout/);
  assert.equal(calls,1);
});

test('v204 a pending POST continues across A to B to A, but old UI result is ignored',async()=>{
  const a={scope:'A|person|token',revision:0};
  const b=nextGroupSendOwner202(a,'B|person|token');
  const newA=nextGroupSendOwner202(b,a.scope);
  let resolve;
  let calls=0;
  const request=dispatchGroupSend204(()=>{
    calls++;
    return new Promise(r=>{resolve=r;});
  });
  assert.equal(calls,1,'POST dispatched before group switch');
  resolve({id:'saved-on-server-in-A'});
  assert.equal((await request).id,'saved-on-server-in-A');
  assert.equal(currentGroupSend202(a.revision,newA),false);
  assert.equal(currentGroupSend202(newA.revision,newA),true);
  assert.equal(calls,1);
});

test('v204 group Send keeps optimistic UI and session-guarded response',()=>{
  const send=group.slice(group.indexOf('function sendSelectedReply()'),
    group.indexOf('async function reactToMessage('));
  for(const expected of [
    'setOutbox(previous => [...activeGroupPending202(previous,sendOwner202.current),',
    'setHiddenSubmittedDraft243(submittedDraft243)',
    'dispatchGroupSend204(()=>onSend(content, replyToId))',
    'if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;',
    'message.ownerRevision202 === startedRevision202',
    "delivery: 'failed' as const",
    'Not confirmed. Check the chat before sending again.',
  ])assert.ok(send.includes(expected),expected);
  assert.ok(!send.includes('Promise.resolve().then(() =>'));
  assert.equal((send.match(/dispatchGroupSend204/g)||[]).length,1);
  assert.ok(!send.includes('setTimeout('));
});

test('v204 My Events group history and pending actions are scoped to the verified session',()=>{
  for(const required of [
    "import {nextGroupSendOwner202,currentGroupSend202} from './groupSendOwner202';",
    'const currentScope204=[activity.id,userId,token,',
    "isForeground?'foreground':'background',windowOpen309?'live':'expired'].join('|');",
    'currentOwner204.current=nextGroupSendOwner202(currentOwner204.current,currentScope204);',
    'const [verifiedRevision204,setVerifiedRevision204]=useState<number|null>(null);',
    'if (!active || !currentWindow309() || !currentGroupSend202(startedRevision204,currentOwner204.current)) return;',
    'setVerifiedRevision204(startedRevision204);',
    'setVerifiedRevision204(null);',
    'currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)',
    'if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current))',
  ])assert.ok(joined.includes(required),required);
  assert.ok(joined.includes('setMessages(rows);'));
  assert.ok(joined.includes('return saved;'));
});

test('v204 background-to-foreground must require a new verified group session',()=>{
  const before={scope:'A|user1|token|foreground',revision:5};
  const hidden=nextGroupSendOwner202(before,'A|user1|token|background');
  const resumed=nextGroupSendOwner202(hidden,'A|user1|token|foreground');
  assert.equal(currentGroupSend202(before.revision,resumed),false);
  assert.equal(currentGroupSend202(hidden.revision,resumed),false);
  assert.equal(currentGroupSend202(resumed.revision,resumed),true);
  assert.ok(joined.includes("isForeground?'foreground':'background',windowOpen309?'live':'expired'].join('|')"));
  assert.ok(joined.includes(
    'currentGroupSend202(verifiedRevision204??-1,currentOwner204.current)'));
  assert.ok(joined.includes('setVerifiedRevision204(startedRevision204)'));
});

test('v204 stale A -> B -> A reaction response cannot overwrite the new group',()=>{
  const react=joined.slice(joined.indexOf('async function react(messageId: string, emoji: string, quickAdd245=false)'),
    joined.indexOf('const verifiedChat118 ='));
  assert.ok(react.includes('const startedRevision204=currentOwner204.current.revision;'));
  assert.ok(react.includes('return await reactionWriteAndRefresh220('));
  assert.ok(react.includes('applyHistoryRead221(snapshot.ticket,snapshot.rows)'));
  assert.ok(react.includes('const stillCurrent=()=>currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)&&'));
  assert.ok(react.includes('if(stillCurrent())'));
  assert.ok(react.includes('Reaction could not be saved. Please retry.'));
});

test('v204 no new API endpoints or networking inside pure dispatch helper',()=>{
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('api('));
  assert.ok(!helper.includes('setTimeout('));
  assert.ok(!helper.includes('AsyncStorage'));
  assert.ok(!helper.includes('SecureStore'));
});

test('v204 TypeScript and TSX parse cleanly after group Send lifecycle changes',()=>{
  for(const [name,source,kind] of [
    ['dispatchGroupSend204.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
    ['JoinedChatPanel.tsx',joined,ts.ScriptKind.TSX],
  ]){
    const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(tree.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
