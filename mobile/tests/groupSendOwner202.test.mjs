import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
  nextGroupSendOwner202,currentGroupSend202,activeGroupPending202,
} from '../groupSendOwner202.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupSendOwner202.ts');
const screen=read('../ChatScreen.tsx');

test('v202 staying within one authenticated group preserves owner identity',()=>{
  const owner={scope:'A|user1|tokenA',revision:0};
  assert.strictEqual(nextGroupSendOwner202(owner,owner.scope),owner);
  assert.equal(currentGroupSend202(owner.revision,owner),true);
});

test('v202 A to B to A creates new revision, never resurrects old messages',()=>{
  const a={scope:'A|user1|tokenA',revision:0};
  const b=nextGroupSendOwner202(a,'B|user1|tokenA');
  const backToA=nextGroupSendOwner202(b,a.scope);
  assert.equal(b.revision,1);
  assert.equal(backToA.revision,2);
  assert.equal(backToA.scope,a.scope);
  assert.equal(currentGroupSend202(a.revision,backToA),false);
  assert.equal(currentGroupSend202(backToA.revision,backToA),true);
});

test('v202 account and token switch invalidate earlier pending sends',()=>{
  const before={scope:'A|user1|tokenA',revision:2};
  for(const scope of ['A|user2|tokenA','A|user1|tokenB']){
    const after=nextGroupSendOwner202(before,scope);
    assert.equal(currentGroupSend202(before.revision,after),false);
  }
});

test('v202 only current-session optimistic bubbles remain visible',()=>{
  const owner={scope:'A|user1|token',revision:5};
  const rows=[{id:'old',ownerRevision202:3},
    {id:'current',ownerRevision202:5},
    {id:'missing'}, {id:'older',ownerRevision202:4}];
  assert.deepEqual(activeGroupPending202(rows,owner),[rows[1]]);
  assert.equal(rows.length,4,'source rows were not mutated');
});

test('v202 malformed session revisions fail closed',()=>{
  const owner={scope:'A',revision:7};
  for(const revision of [-1,1.5,NaN,Infinity,-Infinity,undefined,'7',null]){
    assert.equal(currentGroupSend202(revision,owner),false,JSON.stringify(revision));
  }
});

test('v202 UI filters optimistic rows immediately on group switch',()=>{
  for(const pattern of [
    "import {nextGroupSendOwner202,currentGroupSend202,activeGroupPending202} from './groupSendOwner202';",
    'ownerRevision202?:number;',
    'const sendOwner202=useRef({scope:photoScope124,revision:0});',
    'sendOwner202.current=nextGroupSendOwner202(sendOwner202.current,photoScope124);',
    'activeGroupPending202(outbox,sendOwner202.current)',
    'visibleChatMessages<ChatViewMessage>(messages, scopedOutbox202)',
    'ownerRevision202:startedRevision202',
    'setOutbox([]);',
  ])assert.ok(screen.includes(pattern),pattern);
});

test('v202 POST is dispatched only while its original chat session is active',()=>{
  const send=screen.slice(screen.indexOf('function sendSelectedReply()'),
    screen.indexOf('async function reactToMessage('));
  assert.ok(send.includes('dispatchGroupSend204(()=>onSend(content, replyToId))'));
  assert.ok(!send.includes('Promise.resolve().then(() =>'));
  assert.ok(!send.includes('return onSend(content, replyToId);'));
  assert.ok(send.includes('if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;'));
  assert.ok(send.includes('message.ownerRevision202 === startedRevision202'));
  assert.equal((send.match(/message.ownerRevision202 === startedRevision202/g)||[]).length,2);
  assert.ok(send.includes('onDraftChange(\'\')'));
  assert.ok(send.includes('delivery: \'failed\' as const'));
  assert.ok(!send.includes('setTimeout('));
});

test('v202 session guard is pure and TS/TSX sources still parse',()=>{
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('api('));
  assert.ok(!helper.includes('authToken'));
  for(const [name,source,kind] of [
    ['groupSendOwner202.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
