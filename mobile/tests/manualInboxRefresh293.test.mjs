import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {advanceManualInboxRefresh293} from '../manualInboxRefresh293.ts';

const account='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const another='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const started=()=>({accountId:account,sessionEpoch:3,groupSeen:false,directSeen:false});
const advance=(state,group,direct,overrides={})=>advanceManualInboxRefresh293(
 state,Object.hasOwn(overrides,'account')?overrides.account:account,
 overrides.epoch??3,overrides.eligible??true,
 group,direct,
);
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx');
const helper=read('../manualInboxRefresh293.ts');

test('v293 background polling alone never creates a manual spinner',()=>{
 assert.equal(advance(null,true,true),null);
 assert.equal(advance(null,false,true),null);
 assert.equal(advance(null,true,false),null);
});
test('v293 request remains pending while both authenticated fetches have not started',()=>{
 const request=started();
 assert.strictEqual(advance(request,false,false),request);
});
test('v293 tracks group and DM start independently even if group settles first',()=>{
 const request=started();
 const groupActive=advance(request,true,false);
 assert.equal(groupActive.groupSeen,true);
 assert.equal(groupActive.directSeen,false);
 const groupFinished=advance(groupActive,false,false);
 assert.strictEqual(groupFinished,groupActive);
 const directActive=advance(groupFinished,false,true);
 assert.equal(directActive.directSeen,true);
 assert.equal(advance(directActive,false,false),null);
});
test('v293 a single completed poll is not sufficient to clear the manual indicator',()=>{
 const groupOnly=advance(started(),true,false);
 assert.notEqual(advance(groupOnly,false,false),null);
 const directOnly=advance(started(),false,true);
 assert.notEqual(advance(directOnly,false,false),null);
});
test('v293 both active sources must finish before hiding',()=>{
 const both=advance(started(),true,true);
 assert.equal(both.groupSeen,true);
 assert.equal(both.directSeen,true);
 assert.strictEqual(advance(both,true,false),both);
 assert.strictEqual(advance(both,false,true),both);
 assert.equal(advance(both,false,false),null);
});
test('v293 switching accounts, signing out or backgrounding clears stale refresh UI',()=>{
 const active=advance(started(),true,true);
 assert.equal(advance(active,true,true,{account:another}),null);
 assert.equal(advance(active,true,true,{account:null}),null);
 assert.equal(advance(active,true,true,{eligible:false}),null);
});
test('v293 a new authenticated session invalidates prior refresh state',()=>{
 const active=advance(started(),true,true);
 assert.equal(advance(active,true,true,{epoch:4}),null);
});
test('v293 refresh helpers do not fetch messages or persist session data',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setInterval(','Authorization:'])
  assert.equal(helper.includes(forbidden),false,forbidden);
});
test('v293 real Chats pull control is manual-only, not driven by background requests',()=>{
 assert.ok(app.includes('refreshing={manualRefreshing293}'));
 assert.ok(app.includes('advanceManualInboxRefresh293(current,'));
 assert.ok(app.includes('setManualRefresh293({accountId:userId,sessionEpoch:sessionEpoch.current.snapshot()'));
 assert.ok(app.includes('groupSeen:false,directSeen:false'));
 assert.ok(app.includes('inboxLoading||directInboxLoading||manualRefreshing293)return;'));
 assert.ok(app.includes('const timeout=setTimeout(()=>setManualRefresh293('));
 assert.ok(app.includes('return()=>clearTimeout(timeout);'));
 assert.ok(!app.includes('refreshing={isForeground&&(inboxLoading||directInboxLoading)}'));
});
test('v293 touched TypeScript helper and App TSX parse cleanly',()=>{
 for(const [name,src,kind] of [
  ['manualInboxRefresh293.ts',helper,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
