import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatEditConflict287} from '../chatEditConflict287.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatEditConflict287.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const original=(overrides={})=>({
 id:'m1',sender_id:'user-1',sent_at:'2026-11-23T11:00:00Z',
 content:'Original text',edited_at:null,deleted_at:null,...overrides,
});
const run=(o=original(),c=original())=>chatEditConflict287(o,c);
const section=(text,start,end)=>{
 const a=text.indexOf(start),b=text.indexOf(end,a);
 assert.ok(a>=0&&b>a,'Missing source section '+start);
 return text.slice(a,b);
};
const dmEdit=section(direct,'  async function editOwnMessage(){','  async function reactToDirectMessage(');
const groupEdit=section(group,'  async function saveGroupEdit(){','  function confirmGroupDelete(');

test('v287 exact original is ready to edit',()=>{
 assert.equal(run(),'ready');
});
test('v287 reaction and read receipt updates do not block an Edit',()=>{
 const changed=original({read_at:'2026-11-23T12:00:00Z',
  reactions:[{emoji:'❤️',count:2,mine:true}]});
 assert.equal(run(original(),changed),'ready');
});
test('v287 a new server content version creates a conflict',()=>{
 assert.equal(run(original(),original({content:'Updated elsewhere'})),'changed');
});
test('v287 content changing to empty is a concurrent change',()=>{
 assert.equal(run(original(),original({content:''})),'changed');
});
test('v287 editing same content from another device changes edit version',()=>{
 assert.equal(run(original(),original({edited_at:'2026-11-23T12:00:00Z'})),'changed');
});
test('v287 earlier updated edit time cannot be treated as same version',()=>{
 assert.equal(run(original({edited_at:'2026-11-23T11:10:00Z'}),
  original({edited_at:'2026-11-23T11:05:00Z'})),'changed');
});
test('v287 missing and null edit_at versions compare as same only with identical text',()=>{
 assert.equal(run(original({edited_at:undefined}),original({edited_at:null})),'ready');
 assert.equal(run(original({edited_at:null}),original({edited_at:undefined})),'ready');
});
test('v287 deletion after Edit opened fails closed',()=>{
 assert.equal(run(original(),original({deleted_at:'2026-11-23T12:00:00Z'})),'missing');
});
test('v287 evicted original fails closed',()=>{
 assert.equal(chatEditConflict287(original(),undefined),'missing');
 assert.equal(chatEditConflict287(original(),null),'missing');
});
test('v287 removed local original cannot be used as edit source',()=>{
 const local=original({id:'local-123'});
 assert.equal(run(local,local),'missing');
});
test('v287 replacement of same ID with a different author fails closed',()=>{
 assert.equal(run(original(),original({sender_id:'user-2'})),'missing');
});
test('v287 replacement of same ID with a different sent_at fails closed',()=>{
 assert.equal(run(original(),original({sent_at:'2026-11-23T12:00:00Z'})),'missing');
});
test('v287 other server message ID fails closed',()=>{
 assert.equal(run(original(),original({id:'m2'})),'missing');
});
test('v287 invalid current or original content fails closed',()=>{
 for(const bad of [null,undefined,1,{},[]]){
  assert.equal(run(original({content:bad}),original()),'missing');
  assert.equal(run(original(),original({content:bad})),'missing');
 }
});
test('v287 invalid original identity fails closed',()=>{
 for(const bad of [null,undefined,'',1,false]){
  assert.equal(run(original({id:bad}),original()),'missing');
  assert.equal(run(original({sender_id:bad}),original()),'missing');
  assert.equal(run(original({sent_at:bad}),original()),'missing');
 }
});
test('v287 deleted original is not a valid edit intent',()=>{
 assert.equal(run(original({deleted_at:'2026-11-23T11:01:00Z'}),original()),'missing');
});
test('v287 malformed payloads fail closed without throwing',()=>{
 for(const bad of [null,undefined,false,0,'bad',{},[]]){
  assert.equal(chatEditConflict287(bad,original()),'missing');
  assert.equal(chatEditConflict287(original(),bad),'missing');
 }
});
test('v287 source objects are not mutated by edit conflict detection',()=>{
 const o=Object.freeze(original()),c=Object.freeze(original({content:'new'}));
 assert.equal(chatEditConflict287(o,c),'changed');
 assert.equal(o.content,'Original text');
 assert.equal(c.content,'new');
});
test('v287 Direct checks conflict before starting PATCH and mutating state',()=>{
 assert.ok(dmEdit.includes('const latest287=currentDirectReaction282('));
 assert.ok(dmEdit.includes('const conflict287=chatEditConflict287(editingMessage,latest287);'));
 const check=dmEdit.indexOf("if(conflict287!=='ready')");
 assert.ok(check>=0&&check<dmEdit.indexOf('setMutating(true)'));
 assert.ok(check<dmEdit.indexOf("token,'PATCH'"));
});
test('v287 Group checks conflict before mutation lock and onEditMessage',()=>{
 assert.ok(groupEdit.includes('const latest287=currentGroupReply286('));
 assert.ok(groupEdit.includes('const conflict287=chatEditConflict287(editingMessage,latest287);'));
 const check=groupEdit.indexOf("if(conflict287!=='ready')");
 assert.ok(check>=0&&check<groupEdit.indexOf("beginGroupMutation216('edit'"));
 assert.ok(check<groupEdit.indexOf('const saved288=await onEditMessage(targetId207,text)'));
});
test('v287 conflict leaves typed Edit text intact for both chats',()=>{
 for(const source of [dmEdit,groupEdit]){
  const start=source.indexOf("if(conflict287!=='ready')");
  const end=source.indexOf('return;',start)+7;
  const check=source.slice(start,end);
  assert.ok(check.includes("Alert.alert('Message changed'"));
  for(const banned of ["setEditingText('')","setEditingMessage(null)","setReplyTo(null)",
    'setDraft(', 'onDraftChange(', 'Keyboard.dismiss('])
    assert.ok(!check.includes(banned),banned);
 }
});
test('v287 Direct ACK cannot reinsert a deleted or changed row after a later poll',()=>{
 assert.ok(dmEdit.includes('setMessages(before=>chatEditAck288(editingMessage,saved,'));
 assert.ok(dmEdit.includes("before.find(row=>row.id===editTarget270),submittedEditText288)==='apply'"));
 assert.ok(dmEdit.includes('?mergeDirectMessages(before,[saved]):before'));
 assert.ok(dmEdit.includes('saved.sender_id!==editingMessage.sender_id'));
 assert.ok(dmEdit.includes('saved.sent_at!==editingMessage.sent_at'));
 assert.ok(dmEdit.includes('!!saved.deleted_at'));
});
test('v287 same direct editing intent still guards delayed ACK/keyboard',()=>{
 assert.ok(dmEdit.includes('const savedEditTicket270:SavedEditTicket270={'));
 assert.ok(dmEdit.includes('editIntentRevision270.current===savedEditTicket270.editIntent'));
 assert.ok(dmEdit.includes('allowSavedEditReturn270('));
 assert.ok(dmEdit.includes('setEditingMessage(null);setEditingText(\'\');setSelectedMessage(null);'));
});
test('v287 group keeps group and foreground mutation epoch before write',()=>{
 assert.ok(groupEdit.includes('mutationOwner207.current.scope!==mutationScope207'));
 assert.ok(groupEdit.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(groupEdit.includes('chat.status===\'ACTIVE\''));
 assert.ok(groupEdit.includes('if(!latest287||!canEditOwnText(latest287))return;'));
 assert.ok(groupEdit.includes("beginGroupMutation216('edit',targetId207,startedRevision207)"));
});
test('v287 react/reply and the separate message draft are not modified by guard',()=>{
 for(const banned of ['setReplyTo(', 'setDraft(', 'changePrivateDraft130(',
  'setMessages(', 'send(', 'onSend(', 'api(', 'fetch(', 'Clipboard.', 'Keyboard.'])
  assert.ok(!helper.includes(banned),banned);
});
test('v287 switching Direct peer or auth resets a stale Edit busy indicator',()=>{
 assert.ok(direct.includes('const latestMutating283=useRef(mutating);'));
 assert.ok(direct.includes('React.useLayoutEffect(()=>{latestMutating283.current=mutating;},[mutating]);'));
 assert.ok(direct.includes('latestMutating283.current=false;\n    setMutating(false);\n  },[directScope156,isForeground]);'));
 const idx=dmEdit.indexOf('finally{if(current===instance.current){');
 assert.ok(idx>0);
 assert.ok(dmEdit.includes('latestMutating283.current=false;'));
});

test('v287 mobile helper and both TSX screens parse successfully',()=>{
 for(const [file,source,kind] of [
  ['chatEditConflict287.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const syntax=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(syntax.parseDiagnostics.map(diag=>
    ts.flattenDiagnosticMessageText(diag.messageText,' ')),[],file);
 }
});
