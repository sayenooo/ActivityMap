import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {confirmedDirectRead194} from '../directReadReceipt194.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../directReadReceipt194.ts');
const screen=read('../DirectChatPanel.tsx');

test('v194 accepts genuine ISO read timestamps from an authenticated message',()=>{
  for(const value of [
    '2026-11-22T09:23:44Z',
    '2026-11-22T18:23:44+09:00',
    '2026-11-22T09:23:44.123456+00:00',
    '2024-02-29T23:59:59Z',
  ])assert.equal(confirmedDirectRead194(value),true,value);
});

test('v194 malformed or non-server read indicators never produce a seen check',()=>{
  for(const value of [
    null,undefined,false,true,0,1,{},[], 'yes','yesterday',
    '2026-11-22','2026-11-22T09:23:44',
    '2026-02-30T09:23:44Z','2026-13-22T09:23:44Z',
    '2026-11-22T24:23:44Z','2026-11-22T09:61:44Z',
    '2026-11-22T09:23:60Z','2026-11-22T09:23:44+25:00',
    '2026-11-22T09:23:44+09:60',
    '2026-11-22T09:23:44Z extra',
  ])assert.equal(confirmedDirectRead194(value),false,String(value));
});

test('v194 private screen gets read state only from verified timestamp',()=>{
  assert.ok(screen.includes("import {confirmedDirectRead194} from './directReadReceipt194';"));
  assert.ok(screen.includes('read={confirmedDirectRead194(message.read_at)}'));
  assert.ok(!screen.includes('read={!!message.read_at}'));
  assert.ok(screen.includes("mine?(read?'Read by recipient':'Sent'):null"));
  assert.ok(screen.includes('accessibilityLabel={announcement}'));
  assert.ok(screen.includes("mine&&read?' · ✓✓ Read':''"));
});

test('v194 failure warnings remain visible on the dark private chat',()=>{
  assert.ok(screen.includes("error:{color:'#FFACB4'"));
  assert.ok(screen.includes("failedSendHint130:{flex:1,color:'#FFB4BA'"));
  assert.ok(screen.includes("backgroundColor:'#392A2F'"));
  assert.ok(screen.includes('Copy unsent text'));
});

test('v194 timestamp guard is pure; TS and TSX still parse',()=>{
  for(const unsafe of ['api(', 'fetch(', 'setInterval(', 'SecureStore','AsyncStorage']){
    assert.ok(!helper.includes(unsafe),unsafe);
  }
  for(const [name,source,kind] of [
    ['directReadReceipt194.ts',helper,ts.ScriptKind.TS],
    ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const file=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(file.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
