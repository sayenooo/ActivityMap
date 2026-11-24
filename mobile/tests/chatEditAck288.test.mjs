import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatEditAck288} from '../chatEditAck288.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatEditAck288.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const prior=read('../chatEditConflict287.ts');
const original=(other={})=>({
  id:'msg-1',sender_id:'user-1',sent_at:'2026-11-24T08:00:00Z',
  content:'before',edited_at:null,deleted_at:null,...other,
});
const saved=(other={})=>original({content:'after',edited_at:'2026-11-24T08:05:00Z',...other});
const outcome=(live=original(),response=saved(),source=original(),text='after')=>
  chatEditAck288(source,response,live,text);
const between=(s,a,b)=>{
  const start=s.indexOf(a),end=s.indexOf(b,start);
  assert.ok(start>=0&&end>start,`missing source segment: ${a}`);
  return s.slice(start,end);
};
const dm=between(direct,'  async function editOwnMessage(){','  async function reactToDirectMessage(');
const gm=between(group,'  async function saveGroupEdit(){','  function confirmGroupDelete(');

test('v288 ACK can apply over same unchanged committed original',()=>{
  assert.equal(outcome(),'apply');
});
test('v288 ACK can confirm if parent poll already shows exact saved version',()=>{
  assert.equal(outcome(saved()),'confirmed');
});
test('v288 ACK never overwrites newer text from another device',()=>{
  assert.equal(outcome(original({content:'someone else edited',edited_at:'2026-11-24T08:06:00Z'})),'conflict');
});
test('v288 matching content with different edit version is NOT equivalent ACK',()=>{
  assert.equal(outcome(saved({edited_at:'2026-11-24T08:07:00Z'})),'conflict');
});
test('v288 matching content without version proof is NOT equivalent ACK',()=>{
  assert.equal(outcome(original({content:'after',edited_at:null})),'conflict');
});
test('v288 a deleted original cannot be resurrected after ACK',()=>{
  assert.equal(outcome(original({deleted_at:'2026-11-24T08:06:00Z'})),'conflict');
});
test('v288 missing or evicted original never authorizes application',()=>{
  assert.equal(outcome(null),'conflict');
  assert.equal(chatEditAck288(original(),saved(),undefined,'after'),'conflict');
});
test('v288 ACK to a different message ID fails closed',()=>{
  assert.equal(outcome(original(),saved({id:'other'})),'conflict');
});
test('v288 ACK with a different author fails closed',()=>{
  assert.equal(outcome(original(),saved({sender_id:'other'})),'conflict');
});
test('v288 ACK with different creation timestamp fails closed',()=>{
  assert.equal(outcome(original(),saved({sent_at:'2026-11-24T09:00:00Z'})),'conflict');
});
test('v288 a deleted server ACK fails closed',()=>{
  assert.equal(outcome(original(),saved({deleted_at:'2026-11-24T08:07:00Z'})),'conflict');
});
test('v288 mismatched ACK body does not clear text',()=>{
  assert.equal(outcome(original(),saved({content:'different'})),'conflict');
});
test('v288 whitespace is normalized to submitted trimmed text',()=>{
  assert.equal(outcome(original(),saved(),original(),' after '),'apply');
});
test('v288 blank or malformed submitted text must not confirm',()=>{
  for(const text of ['', '   ',null,0,false,{},[]])
    assert.equal(outcome(original(),saved(),original(),text),'conflict');
  assert.equal(chatEditAck288(original(),saved(),original(),undefined),'conflict');
});
test('v288 original message snapshot is required',()=>{
  assert.equal(outcome(original(),saved(),null),'conflict');
  assert.equal(chatEditAck288(undefined,saved(),original(),'after'),'conflict');
});
test('v288 malformed ACK cannot authorize editor closure',()=>{
  for(const wrong of [null,false,0,{},[]])
    assert.equal(outcome(original(),wrong),'conflict');
  assert.equal(chatEditAck288(original(),undefined,original(),'after'),'conflict');
});
test('v288 sender and timestamp mismatch in currently loaded row fails',()=>{
  assert.equal(outcome(original({sender_id:'other'})),'conflict');
  assert.equal(outcome(original({sent_at:'2026-11-24T07:00:00Z'})),'conflict');
});
test('v288 a provisional original cannot be edited and confirmed',()=>{
  const local=original({id:'local-edit'});
  assert.equal(outcome(local, saved({id:'local-edit'}), local),'conflict');
});
test('v288 edit/read reaction-only updates do not produce false conflict',()=>{
  assert.equal(outcome(original({read_at:'2026-11-24T09:00:00Z',
    reactions:[{emoji:'❤️',count:2,mine:true}]})),'apply');
});
test('v288 already-confirmed version uses exact edited timestamp',()=>{
  assert.equal(outcome(saved({edited_at:'2026-11-24T08:05:00Z'})),'confirmed');
});
test('v288 pure module has no I/O or editor side effects',()=>{
  for(const forbidden of ['fetch(', 'api(', 'Clipboard.', 'setEditingText(',
   'setMessages(', 'Alert.', 'onEditMessage(', 'setDraft(', 'SecureStore', 'AsyncStorage'])
   assert.ok(!helper.includes(forbidden),forbidden);
});
test('v288 Direct checks ACK result before merging or closing Edit',()=>{
  assert.ok(dm.includes('const ack288=chatEditAck288(editingMessage,saved,live288,submittedEditText288);'));
  assert.ok(dm.indexOf("if(ack288==='conflict')")<dm.indexOf('setEditingMessage(null);'));
  assert.ok(dm.includes("if(ack288==='apply')"));
  assert.ok(dm.includes("setMessages(before=>chatEditAck288(editingMessage,saved,"));
  assert.ok(dm.includes("before.find(row=>row.id===editTarget270),submittedEditText288)==='apply'"));
  assert.ok(dm.includes('if(editTypingEpoch288.current!==submittedTypingEpoch288){'));
  assert.ok(dm.includes('setEditingMessage(saved);'));
});
test('v288 Direct new keystrokes increment epoch synchronously',()=>{
  assert.ok(direct.includes('const editTypingEpoch288=useRef(0);'));
  assert.ok(direct.includes('editTypingEpoch288.current+=1;setEditingText(value);'));
  assert.ok(dm.includes('const submittedTypingEpoch288=editTypingEpoch288.current;'));
  assert.ok(dm.includes('const submittedEditText288=editingText;'));
  assert.ok(dm.includes("Alert.alert('Message changed while saving'"));
});
test('v288 Group verifies ACK or parent already-confirmed result',()=>{
  assert.ok(gm.includes('const saved288=await onEditMessage(targetId207,text);'));
  assert.ok(gm.includes('const ack288=chatEditAck288(editingMessage,saved288,live288,text);'));
  assert.ok(gm.includes("if(ack288==='conflict')"));
  assert.ok(gm.includes('committedReply286.current.rows.get(targetId207)'));
});
test('v288 Group preserves newer Edit text by rebasing its message only',()=>{
  assert.ok(group.includes('const editTypingEpoch288=useRef(0);'));
  assert.ok(group.includes('editTypingEpoch288.current+=1;'));
  assert.ok(gm.includes('const submittedTypingEpoch288=editTypingEpoch288.current;'));
  assert.ok(gm.includes('if(editTypingEpoch288.current!==submittedTypingEpoch288){'));
  assert.ok(gm.includes('setEditingMessage(saved288);'));
  assert.ok(gm.indexOf("if(ack288==='conflict')")<gm.indexOf("setEditingText('');"));
});
test('v288 old Edit and Reply intent guards remain operative',()=>{
  assert.ok(dm.includes('editIntentRevision270.current===savedEditTicket270.editIntent'));
  assert.ok(dm.includes('allowSavedEditReturn270('));
  assert.ok(gm.includes('currentGroupSend202(startedRevision207,mutationOwner207.current)'));
  assert.ok(gm.includes('const sameIntent270=editIntentRevision270.current===savedEditTicket270.editIntent;'));
  assert.ok(gm.includes('allowSavedEditReturn270('));
  for(const s of [direct,group])assert.ok(s.includes('onPress={()=>void'));
});
test('v288 existing edit conflict module remains the canonical pre-write policy',()=>{
  assert.ok(helper.includes("chatEditConflict287(original,live)"));
  assert.ok(prior.includes("export function chatEditConflict287("));
  assert.ok(dm.includes('const conflict287=chatEditConflict287(editingMessage,latest287);'));
  assert.ok(gm.includes('const conflict287=chatEditConflict287(editingMessage,latest287);'));
});
test('v288 helper and Direct/Group screens parse as TS/TSX',()=>{
  for(const [name,source,kind] of [
    ['chatEditAck288.ts',helper,ts.ScriptKind.TS],
    ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
