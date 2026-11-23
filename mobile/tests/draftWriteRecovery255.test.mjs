import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';

const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const thread='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const source=readFileSync(new URL('../useChatDraft.ts',import.meta.url),'utf8');
function fake(){
 const values=new Map();
 return {values,async getItemAsync(k){return values.get(k)??null;},
   async setItemAsync(k,v){values.set(k,v);},
   async deleteItemAsync(k){values.delete(k);}};
}

test('v255 failed encrypted update does not overwrite existing persisted text',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(a,'group',thread,'older saved');
 const original=storage.setItemAsync.bind(storage);
 let fail=true;
 storage.setItemAsync=async(k,v)=>{if(fail)throw new Error('device locked');await original(k,v);};
 await assert.rejects(vault.save(a,'group',thread,'new unsaved'),/device locked/);
 await assert.rejects(vault.load(a,'group',thread),/could not be saved/);
 fail=false;
 await vault.save(a,'group',thread,'new unsaved');
 assert.equal(await vault.load(a,'group',thread),'new unsaved');
});

test('v255 retry of a failed first draft writes exact text to encrypted storage',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 let fail=true;const original=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(fail)throw Error('locked');await original(k,v);};
 await assert.rejects(vault.save(a,'private',b,'Emoji 🙂 and newlines\nhello'),/locked/);
 await assert.rejects(vault.load(a,'private',b),/could not be saved/);
 fail=false;
 await vault.save(a,'private',b,'Emoji 🙂 and newlines\nhello');
 assert.equal(await vault.load(a,'private',b),'Emoji 🙂 and newlines\nhello');
});

test('v255 failed delete can be explicitly retried without resurrecting sent text',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(a,'private',b,'sent');
 let fail=true;const original=storage.deleteItemAsync.bind(storage);
 storage.deleteItemAsync=async k=>{if(fail)throw Error('delete locked');await original(k);};
 await assert.rejects(vault.save(a,'private',b,''),/delete locked/);
 await assert.rejects(vault.load(a,'private',b),/could not be saved/);
 fail=false;
 await vault.save(a,'private',b,'');
 assert.equal(await vault.load(a,'private',b),'');
});

test('v255 failure of earlier queued write must not stop later successful edit',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 const original=storage.setItemAsync.bind(storage);
 storage.setItemAsync=async(k,v)=>{if(v==='first')throw Error('first failed');await original(k,v);};
 const first=vault.save(a,'group',thread,'first');
 const second=vault.save(a,'group',thread,'second');
 await assert.rejects(first,/first failed/);
 await second;
 assert.equal(await vault.load(a,'group',thread),'second');
});

test('v255 retry is a new generation protected from an older confirmed Send',async()=>{
 const storage=fake(),vault=new ChatDraftStore(storage);
 await vault.save(a,'group',thread,'same');
 const ticket=vault.captureSend252(a,'group',thread,'same');
 await vault.save(a,'group',thread,'same');
 assert.equal(await vault.confirmSent252(ticket),false);
 assert.equal(await vault.load(a,'group',thread),'same');
});

test('v255 composer only marks latest scoped save failure and preserves visible draft',()=>{
 assert.ok(source.includes('const serial=++writeState255.current.serial;'));
 assert.ok(source.includes('writeState255.current.serial!==serial'));
 assert.ok(source.includes('writeState255.current.failedValue=value;'));
 assert.ok(source.includes('setLoadStatus205({scope,revision:editorRevision249,ready:false,error:true});'));
 assert.ok(source.includes('const failed=writeState255.current.failedValue;'));
 assert.ok(source.includes('if(failed!==null&&accountId&&threadId){'));
 assert.ok(source.includes('drafts.save(accountId,kind,threadId,failed).then('));
 assert.ok(source.includes('setLoadStatus205({scope,revision:editorRevision249,ready:true,error:false});'));
 assert.ok(!source.includes('void drafts.save(accountId,kind,threadId,value).catch(()=>{});'));
 assert.ok(!source.includes('AsyncStorage'));
 assert.ok(!source.includes('console.log'));
});

test('v255 retaining draft and retry changes preserve TypeScript syntax',()=>{
 const ast=ts.createSourceFile('useChatDraft.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
