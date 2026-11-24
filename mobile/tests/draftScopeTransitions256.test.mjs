import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ChatDraftStore} from '../chatDrafts.ts';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
function fake(){
 const values=new Map();
 return {values,async getItemAsync(k){return values.get(k)??null;},
  async setItemAsync(k,v){values.set(k,v);},
  async deleteItemAsync(k){values.delete(k);}};
}
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {resolve,promise};}

test('v256 two accounts with same group ID never share stored text',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(A,'group',T,'account A only');
 assert.equal(await vault.load(B,'group',T),'');
 await vault.save(B,'group',T,'account B only');
 assert.equal(await vault.load(A,'group',T),'account A only');
 assert.equal(await vault.load(B,'group',T),'account B only');
});
test('v256 group and private conversations with same UUID stay distinct',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(A,'group',T,'group announcement');
 await vault.save(A,'private',T,'private note');
 assert.equal(await vault.load(A,'group',T),'group announcement');
 assert.equal(await vault.load(A,'private',T),'private note');
});
test('v256 navigating A to B to A waits for pending A write, without leaking to B',async()=>{
 const storage=fake(),write=storage.setItemAsync.bind(storage);
 const gate=deferred(),started=deferred();
 storage.setItemAsync=async(k,v)=>{
  if(v==='A latest'){started.resolve();await gate.promise;}
  await write(k,v);
 };
 const vault=new ChatDraftStore(storage);
 const pendingA=vault.save(A,'group',T,'A latest');
 await started.promise;
 assert.equal(await vault.load(B,'group',T),'');
 await vault.save(B,'group',T,'B latest');
 const loadA=vault.load(A,'group',T);
 gate.resolve(); await pendingA;
 assert.equal(await loadA,'A latest');
 assert.equal(await vault.load(B,'group',T),'B latest');
});
test('v256 delayed GET for A cannot overwrite fresh A edit or affect B',async()=>{
 const storage=fake(),get=storage.getItemAsync.bind(storage);
 const gate=deferred(),started=deferred(); let once=true;
 const vault=new ChatDraftStore(storage);
 await vault.save(A,'private',T,'A old');
 storage.getItemAsync=async k=>{
   const snapshot=await get(k);
   if(once&&snapshot==='A old'){once=false;started.resolve();await gate.promise;}
   return snapshot;
 };
 const loadingA=vault.load(A,'private',T);
 await started.promise;
 await vault.save(B,'private',T,'B untouched');
 await vault.save(A,'private',T,'A new');
 gate.resolve();
 assert.equal(await loadingA,'A new');
 assert.equal(await vault.load(B,'private',T),'B untouched');
});
test('v256 late server ACK from account A never clears account B draft',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(A,'private',T,'sent from A');
 const ticket=vault.captureSend252(A,'private',T,'sent from A');
 await vault.save(B,'private',T,'keep B');
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(await vault.load(A,'private',T),'');
 assert.equal(await vault.load(B,'private',T),'keep B');
});
test('v256 confirmed clear notifications are scoped to one account and kind',async()=>{
 const vault=new ChatDraftStore(fake());
 let a=0,b=0,group=0;
 const unsubscribe=vault.subscribeConfirmedClear252(A,'private',T,()=>a++);
 vault.subscribeConfirmedClear252(B,'private',T,()=>b++);
 vault.subscribeConfirmedClear252(A,'group',T,()=>group++);
 await vault.save(A,'private',T,'sent');
 assert.equal(await vault.confirmSent252(vault.captureSend252(A,'private',T,'sent')),true);
 assert.deepEqual([a,b,group],[1,0,0]);
 unsubscribe();
 await vault.save(A,'private',T,'sent again');
 assert.equal(await vault.confirmSent252(vault.captureSend252(A,'private',T,'sent again')),true);
 assert.deepEqual([a,b,group],[1,0,0]);
});
test('v256 forged malformed ticket cannot delete a synthetic storage key',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.values.set('activitymap_draft_v1_wrong','secret');
 assert.equal(await vault.confirmSent252({key:'activitymap_draft_v1_wrong',raw:'secret',version:0}),false);
 assert.equal(storage.values.get('activitymap_draft_v1_wrong'),'secret');
});
test('v256 ticket cannot target valid key with arbitrary trailing suffix',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const ticket=vault.captureSend252(A,'group',T,'sent');
 storage.values.set(ticket.key+'_extra','sent');
 assert.equal(await vault.confirmSent252({...ticket,key:ticket.key+'_extra'}),false);
 assert.equal(storage.values.get(ticket.key+'_extra'),'sent');
});
test('v256 UUID case changes cannot bypass canonical account scoping',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(A.toUpperCase(),'group',T.toUpperCase(),'canonical');
 assert.equal(await vault.load(A,'group',T),'canonical');
 assert.equal(await vault.load(B,'group',T),'');
});
test('v256 new ticket guard stays local-only; no network or plaintext persistence',()=>{
 const source=readFileSync(new URL('../chatDrafts.ts',import.meta.url),'utf8');
 assert.ok(source.includes('validDraftKey256.test(ticket.key)'));
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('AsyncStorage'));
});
