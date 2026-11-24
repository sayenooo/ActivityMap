import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const inbox=read('../UnifiedChatsPanel.tsx');
const legacyUnread=read('./chatUnreadShortcut168.test.mjs');

test('v292 pull-to-refresh is native and only on the authenticated Chats tab',()=>{
 assert.ok(app.includes('Pressable, RefreshControl, SafeAreaView'));
 assert.ok(app.includes("refreshControl={screen==='chats'&&!!token&&!!userId"));
 assert.ok(app.includes('<RefreshControl refreshing={isForeground&&(inboxLoading||directInboxLoading)}'));
 assert.ok(app.includes('onRefresh={refreshChats292}'));
 assert.ok(app.includes('keyboardShouldPersistTaps="handled"'));
});
test('v292 pull action reuses current authorized requests, never a second custom endpoint',()=>{
 const start=app.indexOf('  function refreshChats292(){');
 const end=app.indexOf('\n  }',start);
 assert.ok(start>=0&&end>start);
 const handler=app.slice(start,end);
 assert.ok(handler.includes("screen!=='chats'||!token||!userId||!isForeground||switchingAccount||"));
 assert.ok(handler.includes('inboxLoading||directInboxLoading)return;'));
 assert.ok(handler.includes('setInboxRefreshTick(value => value + 1);'));
 assert.ok(handler.includes('setDirectInboxRefreshTick(value => value + 1);'));
 assert.ok(!handler.includes('api('));
 assert.ok(inbox.includes('onPress={onRefresh}'));
});
test('v292 native refresh and secondary Refresh use the same parent action',()=>{
 assert.ok(app.includes('onRefresh={refreshChats292}'));
 assert.ok(inbox.includes('onPress={onRefresh}'));
 assert.ok(legacyUnread.includes('v292 unread shortcut stays available within expanded display tools'));
 assert.ok(inbox.includes('unreadQuick168:{minHeight:48'));
});
test('v292 original inbox permission, preview privacy and manual actions remain in place',()=>{
 for(const str of [
  'buildUnifiedChats(groups,directs,pinsReady101?pins:[])',
  'previewsHidden105?HIDDEN_PREVIEW105',
  'onPress={()=>open(row)} onLongPress={()=>showActions(row)}',
  'onPress={()=>open(person)}',
  'secondaryInboxFolders260(folders).map(renderFolder260)',
  'onPress={onRefresh}',
 ])assert.ok(inbox.includes(str),str);
});
test('v292 App and Inbox parse as TSX with no syntax diagnostics',()=>{
 for(const [name,code] of [['App.tsx',app],['UnifiedChatsPanel.tsx',inbox]]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
