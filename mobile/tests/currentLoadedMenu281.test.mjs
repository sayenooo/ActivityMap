import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentLoadedMenu281} from '../currentLoadedMenu281.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../currentLoadedMenu281.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const row=(id='m1',overrides={})=>({
 id,sender_id:'alice',sent_at:'2026-11-23T10:00:00Z',
 content:'Original text',deleted_at:null,...overrides,
});
const find=(selection,rows,authorized=true)=>
 currentLoadedMenu281(selection,new Map(rows.map(m=>[m.id,m])),authorized);

test('v281 Direct menu resolves canonical currently loaded message',()=>{
 const old=row();
 const live=row('m1',{content:'Edited by sender'});
 assert.strictEqual(find(old,[live]),live);
});
test('v281 newer reaction counts are reflected while menu remains open',()=>{
 const old=row('m1',{reactions:[]});
 const live=row('m1',{reactions:[{emoji:'❤️',count:2,mine:true}]});
 assert.strictEqual(find(old,[live]),live);
});
test('v281 an edited message remains actionable with updated canonical content',()=>{
 const old=row();
 const live=row('m1',{content:'Updated body',edited_at:'2026-11-23T10:05:00Z'});
 assert.equal(find(old,[live])?.content,'Updated body');
});
test('v281 deletion or moderation closes menu instead of exposing text/actions',()=>{
 assert.equal(find(row(),[row('m1',{deleted_at:'2026-11-23T10:05:00Z'})]),null);
});
test('v281 eviction from the latest 100 rows closes the stale menu',()=>{
 assert.equal(find(row(),[row('m2')]),null);
 assert.equal(find(row(),[]),null);
});
test('v281 a different selected ID cannot be rescued by another loaded message',()=>{
 assert.equal(find(row('old'),[row('new')]),null);
});
test('v281 wrong author for reused ID fails closed',()=>{
 assert.equal(find(row(),[row('m1',{sender_id:'mallory'})]),null);
});
test('v281 changed timestamp for reused ID fails closed',()=>{
 assert.equal(find(row(),[row('m1',{sent_at:'2026-11-23T11:00:00Z'})]),null);
});
test('v281 revoked auth/session fails closed even for identical rows',()=>{
 const selected=row(),live=row();
 assert.equal(find(selected,[live],false),null);
 for(const state of [0,1,'true',null,{},[]])
  assert.equal(find(selected,[live],state),null);
 // Passing undefined directly avoids the test fixture's default=true.
 assert.equal(currentLoadedMenu281(selected,new Map([['m1',live]]),undefined),null);
});
test('v281 optimistic rows cannot create contextual private-menu actions',()=>{
 assert.equal(find(row('local-pending'),[row('local-pending')]),null);
});
test('v281 malformed selection never creates menu',()=>{
 const live=row();
 for(const selected of [null,undefined,{},[],true,1,0,'m1'])
  assert.equal(currentLoadedMenu281(selected,new Map([['m1',live]]),true),null);
});
test('v281 missing owner or timestamp fails closed',()=>{
 for(const selected of [row('m1',{sender_id:''}),row('m1',{sent_at:''}),
  row('m1',{sender_id:4}),row('m1',{sent_at:0}),row('',{})])
  assert.equal(find(selected,[row('m1')]),null);
});
test('v281 malformed loaded map fails closed',()=>{
 for(const loaded of [null,undefined,{},[],0,'map'])
  assert.equal(currentLoadedMenu281(row(),loaded,true),null);
});
test('v281 original selected snapshot is never mutated',()=>{
 const old=Object.freeze(row());
 const live=row('m1',{content:'Edited'});
 assert.strictEqual(find(old,[live]),live);
 assert.equal(old.content,'Original text');
});
test('v281 only loaded message content may be displayed',()=>{
 const old=row('m1',{content:'stale private text'});
 const current=row('m1',{content:'live private text'});
 assert.equal(find(old,[current])?.content,'live private text');
});
test('v281 Direct preserves setSelectedMessage and all previous menu actions',()=>{
 assert.ok(direct.includes('const [selectedMessageSnapshot281,setSelectedMessage]=useState<DirectMessage|null>(null);'));
 assert.ok(direct.includes('const selectedMessage=currentLoadedMenu281('));
 assert.ok(direct.includes('selectedMessageSnapshot281,messageById,'));
 assert.ok(direct.includes('messageScope180===directScope156&&isForeground);'));
 assert.ok(direct.includes('<MessageActionPopover180 visible={!!selectedMessage'));
 for(const action of ['reactToDirectMessage(selectedMessage,emoji)',
  'beginDirectReply(selectedMessage,true)','copyDirectMessage(selectedMessage)',
  'forwardDirectMessage284(selectedMessage)','beginDirectEdit(selectedMessage)',
  'saveDirectText(selectedMessage)','deleteOwnMessage(selectedMessage)'])
  assert.ok(direct.includes(action),action);
});
test('v281 Group keeps epoch-masked selection and rebinds to live history',()=>{
 assert.ok(group.includes('const actionMessageSnapshot281=visibleGroupMenu218('));
 assert.ok(group.includes('const actionMessage=currentLoadedMenu281('));
 assert.ok(group.includes('actionMessageSnapshot281,messagesById,'));
 assert.ok(group.includes('messageScope180===photoScope124&&!membersOpen&&isForeground&&'));
 assert.ok(group.includes('currentGroupSend202(menuRevision218,mutationOwner207.current));'));
 assert.ok(group.includes('<MessageActionPopover180 visible={!!actionMessage'));
});
test('v281 group preserves React, Edit, Reply, Copy, Forward and moderation controls',()=>{
 for(const action of ['reactToMessage(actionMessage.id, emoji)',
  'setReplyTo(original286);setActionMessage(null);',
  'copyGroupMessage(actionMessage)','forwardGroupMessage285(actionMessage)',
  'beginGroupEdit(actionMessage)','confirmGroupDelete(actionMessage)',
  'confirmRemoveMedia208(actionMessage.id)','changePin('])
  assert.ok(group.includes(action),action);
});
test('v281 menu never imports network/storage or exposes raw input data',()=>{
 for(const unsafe of ['api(', 'fetch(', 'AsyncStorage','SecureStore',
  'Clipboard.', 'console.', 'setDraft(', 'setMessages(', 'setActionMessage('])
  assert.ok(!helper.includes(unsafe),unsafe);
});
test('v281 TS/TSX source files parse cleanly',()=>{
 for(const [path,source,kind] of [
  ['currentLoadedMenu281.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(diag=>
   ts.flattenDiagnosticMessageText(diag.messageText,' ')),[],path);
 }
});
