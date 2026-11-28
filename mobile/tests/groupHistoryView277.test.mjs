import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {verifiedGroupMessages277} from '../groupHistoryView277.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../groupHistoryView277.ts');
const app=read('../App.tsx');
const old=[{id:'group-A-message',content:'private group data'}];

test('v277 current server-verified group epoch displays its original rows',()=>{
 assert.strictEqual(verifiedGroupMessages277(old,4,4,true),old);
});
test('v277 new JWT/auth epoch hides previous group history before an effect',()=>{
 assert.deepEqual(verifiedGroupMessages277(old,4,5,true),[]);
});
test('v277 activity change A to B hides A history before a new GET',()=>{
 assert.deepEqual(verifiedGroupMessages277(old,4,6,true),[]);
});
test('v277 closing and reopening the same group requires a new verified epoch',()=>{
 assert.deepEqual(verifiedGroupMessages277(old,4,5,true),[]);
 assert.strictEqual(verifiedGroupMessages277(old,5,5,true),old);
});
test('v277 rejected GET cannot unmask old plaintext',()=>{
 assert.deepEqual(verifiedGroupMessages277(old,null,5,true),[]);
});
test('v277 app background and hidden group always conceal message history',()=>{
 assert.deepEqual(verifiedGroupMessages277(old,4,4,false),[]);
});
test('v277 non-boolean active flags do not grant visibility',()=>{
 for(const value of [0,1,'true',null,undefined,{},[]])
  assert.deepEqual(verifiedGroupMessages277(old,4,4,value),[]);
});
test('v277 invalid current revisions fail closed',()=>{
 for(const value of [-1,1.5,NaN,Infinity,'4',null,undefined])
  assert.deepEqual(verifiedGroupMessages277(old,4,value,true),[]);
});
test('v277 invalid verified revisions fail closed',()=>{
 for(const value of [-1,1.5,NaN,Infinity,'4',null,undefined])
  assert.deepEqual(verifiedGroupMessages277(old,value,4,true),[]);
});
test('v277 malformed row collections never render',()=>{
 for(const value of [null,undefined,'plaintext',{message:'data'},42])
  assert.deepEqual(verifiedGroupMessages277(value,4,4,true),[]);
});
test('v277 inaccessible collection remains a stable empty reference',()=>{
 const a=verifiedGroupMessages277(old,4,5,true);
 const b=verifiedGroupMessages277(old,4,7,true);
 assert.strictEqual(a,b);
});
test('v277 helper never changes or deletes existing history rows',()=>{
 const before=JSON.stringify(old);
 verifiedGroupMessages277(old,4,5,true);
 assert.equal(JSON.stringify(old),before);
});
test('v277 App binds group history to a verified view for exact auth epoch',()=>{
 assert.ok(app.includes("import {verifiedGroupMessages277} from './groupHistoryView277';"));
 assert.ok(app.includes('const verifiedGroupRows277=verifiedGroupMessages277('));
 assert.ok(app.includes('messages,verifiedGroupHistoryRevision229.current,'));
 assert.ok(app.includes('historyClock221.current.revision,'));
 assert.ok(app.includes('!!token&&!!userId&&!!selected&&chatOpen&&isForeground&&groupWindowOpen309);'));
 assert.ok(app.includes('chat={verifiedChat229} messages={verifiedGroupRows277}'));
});
test('v277 only an actually accepted authenticated history read grants visibility',()=>{
 const afterValidation=app.indexOf("throw Error('Invalid verified chat response.');");
 const accept=app.indexOf('if(applyHistoryRead221(ticket221,rows)){',afterValidation);
 const verify=app.indexOf('verifiedGroupHistoryRevision229.current=historyRevision226;',accept);
 const setAccess=app.indexOf('setChat(previous=>historyClock221.current.revision===historyRevision226',verify);
 assert.ok(afterValidation>0&&accept>afterValidation&&verify>accept&&setAccess>verify);
 assert.ok(app.slice(accept,accept+350).includes('verifiedGroupHistoryRevision229.current=historyRevision226;'));
});
test('v277 group history view does not alter back-end or persist plaintext',()=>{
 for(const unsafe of ['api(', 'fetch(', 'SecureStore', 'Clipboard.', 
  'AsyncStorage', 'setMessages(', 'console.', 'setTimeout('])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v277 exact source and App parse cleanly as TS and TSX',()=>{
 for(const [filename,source,kind] of [
  ['groupHistoryView277.ts',helper,ts.ScriptKind.TS],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
