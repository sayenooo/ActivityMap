import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentForwardSelection232} from '../forwardSelection232.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const picker=read('../ForwardMessagePicker.tsx');
const helper=read('../forwardSelection232.ts');
const oldTest=read('./messageForward.test.mjs');
const regression228=read('./groupForwardGuard228.test.mjs');
const id='11111111-1111-4111-8111-111111111111';
const chosen={kind:'group',id,title:'Study club'};
test('v232 verified selected group remains available',()=>{
 assert.strictEqual(currentForwardSelection232(chosen,[chosen]),chosen);
});
test('v232 removed group instantly disables its selection',()=>{
 assert.equal(currentForwardSelection232(chosen,[]),null);
});
test('v232 unrelated group cannot inherit chosen destination',()=>{
 assert.equal(currentForwardSelection232(chosen,[{kind:'group',id:'B',title:'Other'}]),null);
});
test('v232 same ID for private chat never inherits group selection',()=>{
 assert.equal(currentForwardSelection232(chosen,[{kind:'private',id,title:'Person'}]),null);
});
test('v232 updated group title uses freshest server data',()=>{
 const updated={kind:'group',id,title:'Updated name'};
 assert.strictEqual(currentForwardSelection232(chosen,[updated]),updated);
});
test('v232 a removed private peer disables Confirm too',()=>{
 const peer={kind:'private',id,title:'Person'};
 assert.equal(currentForwardSelection232(peer,[chosen]),null);
});
test('v232 null selection never triggers a send',()=>{
 assert.equal(currentForwardSelection232(null,[chosen]),null);
});
test('v232 empty selected ID fails closed',()=>{
 assert.equal(currentForwardSelection232({kind:'group',id:'',title:'Missing'},[chosen]),null);
});
test('v232 same destination not chosen if ID changed',()=>{
 assert.equal(currentForwardSelection232(chosen,[{...chosen,id:'C'}]),null);
});
test('v232 selection survives reorder by kind and ID',()=>{
 const target={kind:'group',id,title:'Updated'};
 assert.strictEqual(currentForwardSelection232(chosen,[{kind:'private',id:'X',title:'X'},target]),target);
});
test('v232 no remote call is made inside selection helper',()=>{
 for(const term of ['fetch(','api(','SecureStore','AsyncStorage','setTimeout('])
  assert.equal(helper.includes(term),false,term);
});
test('v232 modal confirms only a currently eligible selection',()=>{
 assert.ok(picker.includes('const activeChosen232=currentForwardSelection232(chosen,shown);'));
 assert.ok(picker.includes('const destination232=activeChosen232;'));
 assert.ok(picker.includes('if(!destination232||submitting.current)return;'));
 assert.ok(picker.includes('disabled={!activeChosen232||busy}'));
 assert.ok(picker.includes('await onSend(destination232,forwardContent(text))'));
});
test('v232 selected row, checkmark and footer reflect live availability',()=>{
 assert.ok(picker.includes('accessibilityState={{selected:activeChosen232?.kind===row.kind&&activeChosen232?.id===row.id}}'));
 assert.ok(picker.includes('To: {activeChosen232.title}'));
 assert.ok(picker.includes('That conversation is no longer available. Choose another.'));
});
test('v232 search no-results message differs from empty inbox',()=>{
 assert.ok(picker.includes('No matching conversations. Try another search.'));
 assert.ok(picker.includes('No available conversations. Join a group or add a friend.'));
});
test('v232 no silent retries or extra POST',()=>{
 assert.ok(picker.includes('submitting.current=true'));
 assert.ok(picker.includes('submitting.current=false'));
 assert.ok(!picker.includes('setTimeout('));
});
test('v232 old messageForward tests use live selection',()=>{
 assert.ok(oldTest.includes('disabled={!activeChosen232||busy}'));
 assert.ok(oldTest.includes('await onSend(destination232,forwardContent(text))'));
 assert.ok(!oldTest.includes('disabled={!chosen||busy}'));
});
test('v232 repaired v228 regression no longer contains invalid multiline string',()=>{
 assert.ok(regression228.includes("const guard=forward.indexOf('mayForwardToCurrentGroup228(target.id,');"));
 assert.ok(regression228.includes('visible231?.kind==='));
});
test('v232 Forward UI and tests parse in TS/JS without syntax errors',()=>{
 for(const [name,src,kind] of [
  ['ForwardMessagePicker.tsx',picker,ts.ScriptKind.TSX],
  ['forwardSelection232.ts',helper,ts.ScriptKind.TS],
  ['groupForwardGuard228.test.mjs',regression228,ts.ScriptKind.JS],
  ['messageForward.test.mjs',oldTest,ts.ScriptKind.JS],
 ]){
  const ast=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
