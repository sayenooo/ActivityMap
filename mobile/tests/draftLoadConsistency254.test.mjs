import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ChatDraftStore} from '../chatDrafts.ts';
const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const g='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
function fake(){
 const values=new Map();
 return {values,async getItemAsync(k){return values.get(k)??null;},
   async setItemAsync(k,v){values.set(k,v);},
   async deleteItemAsync(k){values.delete(k);}};
}
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}

test('v254 stable encrypted draft read remains unchanged',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',g,'hello');
 assert.equal(await vault.load(a,'group',g),'hello');
});
test('v254 brand-new chat safely loads empty draft',async()=>{
 const vault=new ChatDraftStore(fake());
 assert.equal(await vault.load(a,'private',b),'');
});
test('v254 read rechecks when new text is saved while SecureStore GET is pending',async()=>{
 const storage=fake(),old=storage.getItemAsync.bind(storage);
 const gate=deferred(),started=deferred();let reads=0;
 storage.getItemAsync=async k=>{
   const captured=await old(k);reads+=1;
   if(reads===1){started.resolve();await gate.promise;}
   return captured;
 };
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',g,'old');
 const loading=vault.load(a,'group',g);
 await started.promise;
 const newer=vault.save(a,'group',g,'new');
 gate.resolve();await newer;
 assert.equal(await loading,'new');
 assert.equal(reads,2);
});
test('v254 same-text fresh write still invalidates stale read generation',async()=>{
 const storage=fake(),old=storage.getItemAsync.bind(storage);
 const gate=deferred(),started=deferred();let reads=0;
 storage.getItemAsync=async k=>{
   const oldValue=await old(k);reads+=1;
   if(reads===1){started.resolve();await gate.promise;}
   return oldValue;
 };
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'private',b,'same');
 const loading=vault.load(a,'private',b);await started.promise;
 const change=vault.save(a,'private',b,'same');gate.resolve();await change;
 assert.equal(await loading,'same');
 assert.equal(reads,2);
});
test('v254 load awaits original queued encrypted write before reading',async()=>{
 const storage=fake(),old=storage.setItemAsync.bind(storage);
 const gate=deferred(),started=deferred();let reads=0;
 storage.setItemAsync=async(k,v)=>{started.resolve();await gate.promise;await old(k,v);};
 const originalRead=storage.getItemAsync.bind(storage);
 storage.getItemAsync=async k=>{reads+=1;return originalRead(k);};
 const vault=new ChatDraftStore(storage);
 const saving=vault.save(a,'group',g,'pending');await started.promise;
 const loading=vault.load(a,'group',g);
 await Promise.resolve();assert.equal(reads,0);
 gate.resolve();await saving;
 assert.equal(await loading,'pending');
 assert.equal(reads,1);
});
test('v254 confirmed Send during GET is reflected by fresh empty read',async()=>{
 const storage=fake(),old=storage.getItemAsync.bind(storage);
 const gate=deferred(),started=deferred();let reads=0;
 storage.getItemAsync=async k=>{
   const snapshot=await old(k);reads+=1;
   if(reads===1){started.resolve();await gate.promise;}
   return snapshot;
 };
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',g,'sent');
 const ticket=vault.captureSend252(a,'group',g,'sent');
 const loading=vault.load(a,'group',g);await started.promise;
 assert.equal(await vault.confirmSent252(ticket),true);
 gate.resolve();
 assert.equal(await loading,'');
 assert.equal(reads,3);
});
test('v254 concurrent edits bounded retries fail closed rather than show stale',async()=>{
 const storage=fake();let vault;
 let reads=0;
 const original=storage.getItemAsync.bind(storage);
 storage.getItemAsync=async k=>{
   const snapshot=await original(k);
   reads+=1;
   if(reads<=4)void vault.save(a,'group',g,'edit '+reads);
   return snapshot;
 };
 vault=new ChatDraftStore(storage);
 await vault.save(a,'group',g,'original');
 await assert.rejects(vault.load(a,'group',g),/Chat draft changed while loading\. Retry/);
 assert.equal(reads,4);
 assert.equal(await vault.load(a,'group',g),'edit 4');
});
test('v254 save failure while loading is not swallowed as valid hydration',async()=>{
 const storage=fake();
 storage.setItemAsync=async()=>{throw Error('secure write failed');};
 const vault=new ChatDraftStore(storage);
 const saving=vault.save(a,'private',b,'unsaved').catch(()=>{});
 await assert.rejects(vault.load(a,'private',b),/secure write failed/);
 await saving;
});
test('v254 after failed in-flight write explicit retry reads persisted truth',async()=>{
 const storage=fake(),old=storage.setItemAsync.bind(storage);
 let fail=true;
 storage.setItemAsync=async(k,v)=>{if(fail)throw Error('blocked');await old(k,v);};
 const vault=new ChatDraftStore(storage);
 const saving=vault.save(a,'private',b,'new').catch(()=>{});
 await assert.rejects(vault.load(a,'private',b),/blocked/);
 await saving;fail=false;
 assert.equal(vault.failedDraft257(a,'private',b),'new');
 await assert.rejects(vault.load(a,'private',b),/could not be saved/);
 await vault.save(a,'private',b,'new');
 assert.equal(await vault.load(a,'private',b),'new');
});
test('v254 independent account changes do not invalidate another account read',async()=>{
 const storage=fake(),old=storage.getItemAsync.bind(storage);
 const gate=deferred(),started=deferred();let readsA=0;
 storage.getItemAsync=async k=>{
   const snap=await old(k);
   if(k.includes(a.replace(/-/g,''))){readsA+=1;if(readsA===1){started.resolve();await gate.promise;}}
   return snap;
 };
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',g,'account A');
 const loading=vault.load(a,'group',g);await started.promise;
 await vault.save(b,'group',g,'account B');gate.resolve();
 assert.equal(await loading,'account A');assert.equal(readsA,1);
 assert.equal(await vault.load(b,'group',g),'account B');
});
test('v254 unchanged GET does not cause a retry or a busy loop',async()=>{
 const storage=fake(),old=storage.getItemAsync.bind(storage);let reads=0;
 storage.getItemAsync=async k=>{reads++;return old(k);};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',g,'okay');
 assert.equal(await vault.load(a,'group',g),'okay');assert.equal(reads,1);
});
test('v254 invalid draft key still fails without opening encrypted storage',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await assert.rejects(vault.load('not-a-uuid','group',g),/Invalid chat draft scope/);
 assert.equal(storage.values.size,0);
});
test('v254 helper change contains version proof and bounded Retry contract',()=>{
 const source=readFileSync(new URL('../chatDrafts.ts',import.meta.url),'utf8');
 assert.ok(source.includes('for(let attempt=0;attempt<4;attempt++)'));
 assert.ok(source.includes('const before=this.versions252.get(key)??0;'));
 assert.ok(source.includes('await this.pending.get(key);'));
 assert.ok(source.includes('if((this.versions252.get(key)??0)===before)return value;'));
 assert.ok(source.includes("throw new Error('Chat draft changed while loading. Retry.');"));
});
