import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';

const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const source=file=>readFileSync(new URL(file,import.meta.url),'utf8');
function fake(){
 const values=new Map();
 return {values,
   async getItemAsync(key){return values.get(key)??null;},
   async setItemAsync(key,value){values.set(key,value);},
   async deleteItemAsync(key){values.delete(key);}};
}
function deferred(){
 let resolve;const promise=new Promise(r=>{resolve=r;});
 return {resolve,promise};
}

test('v259 explicit full Sign out removes plaintext failed-write recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('secure storage locked');};
 await assert.rejects(vault.save(A,'private',T,'unsaved'),/locked/);
 assert.equal(vault.failedDraft257(A,'private',T),'unsaved');
 vault.discardVolatileDrafts259();
 assert.equal(vault.failedDraft257(A,'private',T),null);
});

test('v259 delayed failed write from before Sign out cannot recreate recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const started=deferred(),gate=deferred();
 storage.setItemAsync=async()=>{started.resolve();await gate.promise;throw Error('late failure');};
 const request=vault.save(A,'group',T,'queued before exit');
 await started.promise;
 vault.discardVolatileDrafts259();
 gate.resolve();
 await assert.rejects(request,/late failure/);
 assert.equal(vault.failedDraft257(A,'group',T),null);
});

test('v259 new authenticated editor may recover a NEW failed write',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('locked');};
 vault.discardVolatileDrafts259();
 await assert.rejects(vault.save(B,'private',T,'new session'));
 assert.equal(vault.failedDraft257(B,'private',T),'new session');
 assert.equal(vault.failedDraft257(A,'private',T),null);
});

test('v259 discard never deletes a successfully persisted encrypted draft',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'group',T,'saved securely');
 const previousSize=storage.values.size;
 vault.discardVolatileDrafts259();
 assert.equal(storage.values.size,previousSize);
 assert.equal(await vault.load(A,'group',T),'saved securely');
});

test('v259 prior failed-write completion cannot erase newer session recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const started=deferred(),gate=deferred();
 storage.setItemAsync=async(key,value)=>{
   if(value==='old'){started.resolve();await gate.promise;throw Error('old failed');}
   throw Error('new failed');
 };
 const old=vault.save(A,'private',T,'old');
 await started.promise;
 vault.discardVolatileDrafts259();
 const newer=vault.save(A,'private',T,'new');
 gate.resolve();
 await assert.rejects(old,/old failed/);
 await assert.rejects(newer,/new failed/);
 assert.equal(vault.failedDraft257(A,'private',T),'new');
});

test('v259 old Send ACK still cannot erase newer failed write recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'group',T,'old');
 const ticket=vault.captureSend252(A,'group',T,'old');
 storage.setItemAsync=async()=>{throw Error('offline');};
 await assert.rejects(vault.save(A,'group',T,'new'));
 assert.equal(await vault.confirmSent252(ticket),false);
 assert.equal(vault.failedDraft257(A,'group',T),'new');
});

test('v259 repeated Sign out remains idempotent for visible failed-draft state',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('offline');};
 await assert.rejects(vault.save(A,'private',T,'sensitive'));
 vault.discardVolatileDrafts259();
 vault.discardVolatileDrafts259();
 assert.equal(vault.failedDraft257(A,'private',T),null);
});

test('v259 switch-account flow intentionally retains account-scoped recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('device locked');};
 await assert.rejects(vault.save(A,'private',T,'A only'));
 assert.equal(vault.failedDraft257(B,'private',T),null);
 assert.equal(vault.failedDraft257(A,'private',T),'A only');
});

test('v259 full logout and expired-session paths revoke volatile recovery synchronously',()=>{
 const app=source('../App.tsx');
 const logout=app.slice(app.indexOf('function logout()'),app.indexOf('async function expireSession('));
 const expired=app.slice(app.indexOf('async function expireSession('),app.indexOf('function signInWithSavedAccount('));
 const switching=app.slice(app.indexOf('async function switchAccount()'),app.indexOf('function logout()'));
 assert.ok(app.includes("import {chatDraftVault106} from './chatDraftVault106';"));
 assert.ok(logout.includes('chatDraftVault106.discardVolatileDrafts259();'));
 assert.ok(expired.includes('chatDraftVault106.discardVolatileDrafts259();'));
 assert.ok(logout.indexOf('discardVolatileDrafts259()')<logout.indexOf('clearLiveAccount()'));
 assert.ok(expired.indexOf('discardVolatileDrafts259()')<expired.indexOf('clearLiveAccount()'));
 assert.ok(!switching.includes('discardVolatileDrafts259()'));
});

test('v259 vault neither syncs failed-draft plaintext to API nor changes stored keys',()=>{
 const vault=source('../chatDrafts.ts');
 assert.ok(vault.includes('private volatileEpoch259=0;'));
 assert.ok(vault.includes('this.volatileEpoch259===volatileEpochAtSave259'));
 assert.ok(vault.includes('this.failedWrites257.clear();'));
 assert.ok(vault.includes("'activitymap_draft_v1_'"));
 assert.ok(!vault.includes('AsyncStorage'));
 assert.ok(!vault.includes('fetch('));
});

test('v259 edited TS/TSX retains valid parse syntax',()=>{
 for(const [name,kind] of [['chatDrafts.ts',ts.ScriptKind.TS],['App.tsx',ts.ScriptKind.TSX]]){
   const parsed=ts.createSourceFile(name,source('../'+name),ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(parsed.parseDiagnostics.map(e=>
     ts.flattenDiagnosticMessageText(e.messageText,' ')),[],name);
 }
});
