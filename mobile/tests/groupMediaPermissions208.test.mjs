import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canModerateGroupMedia208} from '../groupMediaPermissions208.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const src=read('../groupMediaPermissions208.ts');
const screen=read('../ChatScreen.tsx');
const message={id:'confirmed-media',sender_id:'author',media:{kind:'photo',status:'visible'}};

test('v208 author may remove own photo without organizer privileges',()=>{
  assert.equal(canModerateGroupMedia208(message,'author',false,'remove'),true);
  assert.equal(canModerateGroupMedia208({...message,media:{kind:'video',status:'visible'}},'author',false,'remove'),true);
});

test('v208 author may remove their own pending group photo',()=>{
  const pending={...message,media:{kind:'photo',status:'pending'}};
  assert.equal(canModerateGroupMedia208(pending,'author',false,'remove'),true);
});

test('v208 author cannot approve pending media without moderator permissions',()=>{
  const pending={...message,media:{kind:'photo',status:'pending'}};
  assert.equal(canModerateGroupMedia208(pending,'author',false,'approve'),false);
});

test('v208 organizer can approve pending photos and videos',()=>{
  for(const kind of ['photo','video'])
    assert.equal(canModerateGroupMedia208({...message,media:{kind,status:'pending'}},'mod',true,'approve'),true);
});

test('v208 organizer cannot approve already-visible attachment',()=>{
  assert.equal(canModerateGroupMedia208(message,'mod',true,'approve'),false);
});

test('v208 organizer can remove another sender’s visible or pending media',()=>{
  for(const status of ['pending','visible'])
    assert.equal(canModerateGroupMedia208({...message,media:{kind:'video',status}},'mod',true,'remove'),true);
});

test('v208 other group members cannot remove another person’s media',()=>{
  assert.equal(canModerateGroupMedia208(message,'other',false,'remove'),false);
  assert.equal(canModerateGroupMedia208(message,undefined,false,'remove'),false);
});

test('v208 removed, malformed, deleted or local media cannot be moderated',()=>{
  for(const bad of [
    null,undefined,{...message,id:''},{...message,id:'local-2'},
    {...message,id:'x'.repeat(129)},{...message,deleted_at:'2026-11-22'},
    {...message,media:null},{...message,media:{kind:'text',status:'visible'}},
    {...message,media:{kind:'photo',status:'removed'}},
    {...message,media:{kind:'video',status:'pending-unknown'}},
  ]){
    assert.equal(canModerateGroupMedia208(bad,'mod',true,'remove'),false);
    assert.equal(canModerateGroupMedia208(bad,'mod',true,'approve'),false);
  }
});

test('v208 permissions checked before moderation POST and before Remove alert',()=>{
  for(const text of [
    "import {canModerateGroupMedia208} from './groupMediaPermissions208';",
    "!canModerateGroupMedia208(messages.find(row=>row.id===messageId),",
    "userId,groupSettings?.can_manage===true,action))return;",
    "userId,groupSettings?.can_manage===true,'remove'))return;",
    "if(!currentGroupSend202(revision208,mutationOwner207.current))return;",
    "void moderateMedia(messageId,'remove');",
  ])assert.ok(screen.includes(text),text);
});

test('v208 permission helper uses no network or permission escalation',()=>{
  assert.ok(!src.includes('api('));
  assert.ok(!src.includes('fetch('));
  assert.ok(!src.includes('setTimeout('));
  assert.ok(!src.includes('authToken'));
});

test('v208 helper and Group Chat UI are valid TypeScript sources',()=>{
  for(const [name,body,kind] of [
    ['groupMediaPermissions208.ts',src,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
