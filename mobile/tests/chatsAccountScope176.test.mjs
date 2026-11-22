import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
  chatInboxViewFor176,updateChatFolder176,updateChatSearch176,
} from '../chatInboxAccountScope176.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const panel=read('../UnifiedChatsPanel.tsx');
const helper=read('../chatInboxAccountScope176.ts');
const a='11111111-1111-4111-8111-111111111111';
const b='22222222-2222-4222-8222-222222222222';
const view={accountId:a,search:'Seoul tennis',folder:'unread'};

test('v176 current account retains its own search and folder',()=>{
  assert.deepEqual(chatInboxViewFor176(view,a),view);
});
test('v176 switching account immediately clears previous search and folder',()=>{
  assert.deepEqual(chatInboxViewFor176(view,b),{accountId:b,search:'',folder:'all'});
});
test('v176 old account is cleared even before an effect or async storage load',()=>{
  const next=chatInboxViewFor176(view,b);
  assert.equal(next.search,'');
  assert.equal(next.folder,'all');
});
test('v176 returning to previous account does not resurrect a private search',()=>{
  const swapped=updateChatSearch176(view,b,'new search');
  assert.deepEqual(chatInboxViewFor176(swapped,a),{accountId:a,search:'',folder:'all'});
});
test('v176 typing in same account keeps its folder selection',()=>{
  assert.deepEqual(updateChatSearch176(view,a,'Yoga'),{...view,search:'Yoga'});
});
test('v176 choosing a folder in same account keeps its search',()=>{
  assert.deepEqual(updateChatFolder176(view,a,'drafts'),{...view,folder:'drafts'});
});
test('v176 old owner cannot inject its search through a late input event',()=>{
  assert.deepEqual(updateChatSearch176(view,b,'b query'),{
    accountId:b,search:'b query',folder:'all',
  });
});
test('v176 old owner cannot inject its folder through a late tab event',()=>{
  assert.deepEqual(updateChatFolder176(view,b,'groups'),{
    accountId:b,search:'',folder:'groups',
  });
});
test('v176 invalid active account never inherits previous view',()=>{
  for(const id of ['', '  '])
    assert.deepEqual(chatInboxViewFor176(view,id),{accountId:'',search:'',folder:'all'});
});
test('v176 malformed or unknown folder safely defaults to All',()=>{
  assert.equal(chatInboxViewFor176({...view,folder:'unknown'},a).folder,'all');
  assert.equal(updateChatFolder176(view,a,'fake').folder,'all');
});
test('v176 missing state starts with a clean all-chat view',()=>{
  assert.deepEqual(chatInboxViewFor176(undefined,a),{accountId:a,search:'',folder:'all'});
  assert.deepEqual(chatInboxViewFor176(null,a),{accountId:a,search:'',folder:'all'});
});
test('v176 invalid search input never becomes a displayed object',()=>{
  assert.equal(updateChatSearch176(view,a,null).search,'');
});
test('v176 account view model never fetches or persists message data',()=>{
  for(const forbidden of ['SecureStore','AsyncStorage','fetch(', 'api(', 'setTimeout(', 'setInterval(', 'markRead('])
    assert.ok(!helper.includes(forbidden),forbidden);
});
test('v176 panel derives visible search and folder from active account every render',()=>{
  assert.ok(panel.includes('chatInboxViewFor176(view176,accountId)'));
  assert.ok(panel.includes('setView176(previous=>updateChatSearch176(previous,accountId,next))'));
  assert.ok(panel.includes('setView176(previous=>updateChatFolder176(previous,accountId,next))'));
});
test('v176 keeps original search clearing, folder action, and unread shortcut',()=>{
  assert.ok(panel.includes('value={search} onChangeText={setSearch}'));
  assert.ok(panel.includes("setFolder('all');setSearch('');"));
  assert.ok(panel.includes('const unreadQuickTarget=unreadQuickTarget168(folder,activeUnread);'));
});
test('v176 keeps existing verified chat data and server-scoped open routes',()=>{
  assert.ok(panel.includes('buildUnifiedChats(groups,directs,pinsReady101?pins:[])'));
  assert.ok(panel.includes('onOpenGroup(row.group)'));
  assert.ok(panel.includes('onOpenPrivate(row.peer)'));
  assert.ok(panel.includes('filterHiddenPreviewSearch105('));
});
test('v176 both helper and UI parse as TypeScript/TSX',()=>{
  for(const [name,src,kind] of [
    ['model',helper,ts.ScriptKind.TS],['panel',panel,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
    assert.equal(parsed.parseDiagnostics.length,0,name);
  }
});
