import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';
import {scanDraftIndicators106} from '../draftInbox106.ts';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const T='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const Q='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const rows=[{key:'private:'+T,kind:'private'},{key:'group:'+Q,kind:'group'}];
function fake(){
 const values=new Map();return {values,
  async getItemAsync(k){return values.get(k)??null;},
  async setItemAsync(k,v){values.set(k,v);},
  async deleteItemAsync(k){values.delete(k);}};
}

test('v258 one recovered private draft does not block another saved group entry',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'group',Q,'Hiking!');
 const set=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(v==='Unsent private')throw Error('locked');await set(k,v);};
 await assert.rejects(vault.save(A,'private',T,'Unsent private'));
 const keys=await scanDraftIndicators106(A,rows,vault);
 assert.deepEqual(keys,['private:'+T,'group:'+Q]);
 assert.ok(keys.every(k=>!k.includes('Unsent')));
});
test('v258 B cannot list account A failed draft even when both have same peer',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('blocked');};
 await assert.rejects(vault.save(A,'private',T,'private A'));
 assert.deepEqual(await scanDraftIndicators106(B,rows,vault),[]);
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),['private:'+T]);
});
test('v258 revoked chat is not exposed even when its failed write remains in memory',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('device locked');};
 await assert.rejects(vault.save(A,'private',T,'revoked content'));
 assert.deepEqual(await scanDraftIndicators106(A,[{key:'group:'+Q,kind:'group'}],vault),[]);
});
test('v258 empty failed deletion is not reported as active draft',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(A,'private',T,'sent');
 storage.deleteItemAsync=async()=>{throw Error('delete failed');};
 await assert.rejects(vault.save(A,'private',T,''));
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),[]);
});
test('v258 successful Retry uses persisted version, not stale recoverable indicator',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage),set=storage.setItemAsync.bind(storage);
 let fail=true;storage.setItemAsync=async(k,v)=>{if(fail)throw Error('blocked');await set(k,v);};
 await assert.rejects(vault.save(A,'private',T,'later'));
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),['private:'+T]);
 fail=false;await vault.save(A,'private',T,'later');
 assert.equal(vault.failedDraft257(A,'private',T),null);
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),['private:'+T]);
 await vault.save(A,'private',T,'');
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),[]);
});
test('v258 unrelated encrypted read failures still propagate instead of hiding messages',async()=>{
 const vault={async load(){throw Error('read locked');},failedDraft257(){return null;}};
 await assert.rejects(scanDraftIndicators106(A,rows,vault),/read locked/);
});
test('v258 scans do not require new vault methods on old test doubles',async()=>{
 const vault={async load(){return 'real draft';}};
 assert.deepEqual(await scanDraftIndicators106(A,rows,vault),rows.map(x=>x.key));
});
test('v258 no unauthorized or malformed keys are inspected for recovery',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 storage.setItemAsync=async()=>{throw Error('blocked');};
 await assert.rejects(vault.save(A,'private',T,'A only'));
 const keys=await scanDraftIndicators106(A,[{key:'private:'+T,kind:'group'},{key:'private:bad',kind:'private'},{key:'private:'+T,kind:'private'}],vault);
 assert.deepEqual(keys,['private:'+T]);
});
test('v258 helper does not send or persist draft plaintext outside secure vault',()=>{
 const src=readFileSync(new URL('../draftInbox106.ts',import.meta.url),'utf8');
 assert.ok(src.includes('vault.failedDraft257?.(accountId,row.kind,threadId)'));
 assert.ok(src.includes('return candidate.filter(row=>hasDraft.has(row.key)).map(row=>row.key)'));
 assert.ok(!src.includes('AsyncStorage')&&!src.includes('fetch('));
 const ast=ts.createSourceFile('draftInbox106.ts',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
