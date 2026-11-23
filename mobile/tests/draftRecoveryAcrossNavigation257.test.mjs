import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
function fake(){
 const values=new Map();return {values,
  async getItemAsync(k){return values.get(k)??null;},
  async setItemAsync(k,v){values.set(k,v);},
  async deleteItemAsync(k){values.delete(k);}};
}

test('v257 remounted editor refuses stale persisted text and restores failed write from memory',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'private',T,'old persisted');
 const set=storage.setItemAsync.bind(storage);
 let fail=true;
 storage.setItemAsync=async(k,v)=>{if(fail)throw Error('SecureStore offline');await set(k,v);};
 await assert.rejects(vault.save(A,'private',T,'new text before navigation'),/offline/);
 assert.equal(vault.failedDraft257(A,'private',T),'new text before navigation');
 await assert.rejects(vault.load(A,'private',T),/could not be saved/);
 // The user can switch to account B without surfacing A's unsaved text.
 assert.equal(await vault.load(B,'private',T),'');
 assert.equal(vault.failedDraft257(B,'private',T),null);
 fail=false;
 await vault.save(A,'private',T,vault.failedDraft257(A,'private',T));
 assert.equal(vault.failedDraft257(A,'private',T),null);
 assert.equal(await vault.load(A,'private',T),'new text before navigation');
});

test('v257 A to B to A failure recovery remains scoped to account and chat type',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const set=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(v==='unsaved A')throw Error('locked');await set(k,v);};
 await assert.rejects(vault.save(A,'group',T,'unsaved A'));
 await vault.save(B,'group',T,'saved B');
 await vault.save(A,'private',T,'saved DM');
 assert.equal(vault.failedDraft257(A,'group',T),'unsaved A');
 assert.equal(vault.failedDraft257(B,'group',T),null);
 assert.equal(vault.failedDraft257(A,'private',T),null);
 assert.equal(await vault.load(B,'group',T),'saved B');
 assert.equal(await vault.load(A,'private',T),'saved DM');
 await assert.rejects(vault.load(A,'group',T),/Retry/);
});

test('v257 even a failed deletion of empty draft stays recoverable as empty string',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'group',T,'sent');
 let fail=true;const del=storage.deleteItemAsync.bind(storage);
 storage.deleteItemAsync=async k=>{if(fail)throw Error('locked delete');await del(k);};
 await assert.rejects(vault.save(A,'group',T,''),/locked delete/);
 assert.equal(vault.failedDraft257(A,'group',T),'');
 await assert.rejects(vault.load(A,'group',T),/could not be saved/);
 fail=false;
 await vault.save(A,'group',T,'');
 assert.equal(vault.failedDraft257(A,'group',T),null);
 assert.equal(await vault.load(A,'group',T),'');
});

test('v257 older failed queued save never replaces newer successfully persisted text',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const set=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(v==='outdated')throw Error('old failed');await set(k,v);};
 const old=vault.save(A,'group',T,'outdated');
 const fresh=vault.save(A,'group',T,'current');
 await assert.rejects(old,/old failed/);await fresh;
 assert.equal(vault.failedDraft257(A,'group',T),null);
 assert.equal(await vault.load(A,'group',T),'current');
});

test('v257 latest failed queued save is recovered, never first successful edit',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const set=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(v==='newer')throw Error('newer failed');await set(k,v);};
 const old=vault.save(A,'group',T,'first persisted');
 const latest=vault.save(A,'group',T,'newer');
 await old;await assert.rejects(latest,/newer failed/);
 assert.equal(vault.failedDraft257(A,'group',T),'newer');
 await assert.rejects(vault.load(A,'group',T),/could not be saved/);
});

test('v257 late Send ACK cannot delete recovered newer text from another editor',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'group',T,'old send');
 const ticket=vault.captureSend252(A,'group',T,'old send');
 storage.setItemAsync=async()=>{throw Error('device locked');};
 await assert.rejects(vault.save(A,'group',T,'new unsaved'));
 assert.equal(await vault.confirmSent252(ticket),false);
 assert.equal(vault.failedDraft257(A,'group',T),'new unsaved');
});

test('v257 confirmed send removes obsolete failed-write recovery only after valid ACK',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'private',T,'same');
 storage.setItemAsync=async()=>{throw Error('locked');};
 await assert.rejects(vault.save(A,'private',T,'same'),/locked/);
 assert.equal(vault.failedDraft257(A,'private',T),'same');
 const ticket=vault.captureSend252(A,'private',T,'same');
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(vault.failedDraft257(A,'private',T),null);
 assert.equal(await vault.load(A,'private',T),'');
});

test('v257 invalid scope cannot inspect any in-memory failed draft',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await assert.rejects(()=>vault.load('bad','group',T));
 assert.throws(()=>vault.failedDraft257('bad','group',T),/Invalid chat draft scope/);
 assert.equal(storage.values.size,0);
});

test('v257 hook restores only matching secure failure and leaves sending disabled',()=>{
 const hook=readFileSync(new URL('../useChatDraft.ts',import.meta.url),'utf8');
 const store=readFileSync(new URL('../chatDrafts.ts',import.meta.url),'utf8');
 assert.ok(hook.includes('drafts.failedDraft257(accountId,kind,threadId)'));
 assert.ok(hook.includes('writeState255.current.failedValue=recover257;'));
 assert.ok(hook.includes('value:recover257'));
 assert.ok(hook.includes('ready:false,error:true'));
 assert.ok(store.includes('private failedWrites257=new Map'));
 assert.ok(!store.includes('AsyncStorage'));
 assert.ok(!hook.includes('fetch('));
});

test('v257 hook and vault preserve valid TypeScript syntax',()=>{
 for(const name of ['chatDrafts.ts','useChatDraft.ts']){
  const code=readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
