import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {unreadQuickTarget168} from '../chatUnreadShortcut168.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../chatUnreadShortcut168.ts');
const ui=read('../UnifiedChatsPanel.tsx');
const start=ui.indexOf('    {unreadQuickTarget!==null&&<Pressable');
const end=ui.indexOf('    </Pressable>}',start)+'    </Pressable>}'.length;
const action=ui.slice(start,end);

test('v168 no unread chats means no distracting shortcut in All',()=>{
 assert.equal(unreadQuickTarget168('all',0),null);
});
test('v168 one unread chat opens Unread',()=>{
 assert.equal(unreadQuickTarget168('all',1),'unread');
});
test('v168 two unread chats open Unread',()=>{
 assert.equal(unreadQuickTarget168('all',2),'unread');
});
test('v168 100 unread chats open Unread without truncating state',()=>{
 assert.equal(unreadQuickTarget168('all',100),'unread');
});
test('v168 hundreds of authorized chats remain representable',()=>{
 assert.equal(unreadQuickTarget168('all',999),'unread');
});
test('v168 Unread always offers a one-tap return to All',()=>{
 assert.equal(unreadQuickTarget168('unread',0),'all');
 assert.equal(unreadQuickTarget168('unread',2),'all');
});
test('v168 return remains available if last unread disappears',()=>{
 assert.equal(unreadQuickTarget168('unread',-1),'all');
});
test('v168 pinned folder can jump directly to Unread',()=>{
 assert.equal(unreadQuickTarget168('pinned',3),'unread');
});
test('v168 archived folder can jump to accessible Unread',()=>{
 assert.equal(unreadQuickTarget168('archived',3),'unread');
});
test('v168 drafts folder can jump to Unread',()=>{
 assert.equal(unreadQuickTarget168('drafts',3),'unread');
});
test('v168 private folder can jump to Unread',()=>{
 assert.equal(unreadQuickTarget168('private',3),'unread');
});
test('v168 group folder can jump to Unread',()=>{
 assert.equal(unreadQuickTarget168('groups',3),'unread');
});
test('v168 invitation folder can jump to Unread',()=>{
 assert.equal(unreadQuickTarget168('invitations',3),'unread');
});
test('v168 from other folders with no unread conversations hides shortcut',()=>{
 for(const folder of ['all','pinned','drafts','archived','groups','private','invitations'])
  assert.equal(unreadQuickTarget168(folder,0),null,folder);
});
test('v168 negative unread count never creates a shortcut',()=>{
 for(const count of [-1,-99])assert.equal(unreadQuickTarget168('all',count),null);
});
test('v168 invalid unread counters fail safely',()=>{
 for(const value of [undefined,null,NaN,Infinity,-Infinity,'2',true,false,[],{},0.5,2.1])
  assert.equal(unreadQuickTarget168('all',value),null,String(value));
});
test('v168 unsafe numbers cannot forge unread counts',()=>{
 assert.equal(unreadQuickTarget168('all',Number.MAX_SAFE_INTEGER+1),null);
});
test('v168 pure helper does not mutate caller or store private content',()=>{
 assert.equal(unreadQuickTarget168('all',2),'unread');
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setTimeout(', 'setState(', 'onRead(', 'setMessages('])
  assert.equal(source.includes(forbidden),false,forbidden);
});
test('v168 UI derives unread count only from nonarchived authorized rows',()=>{
 assert.ok(ui.includes('const activeRows=rows.filter(row=>!archivedSet.has(row.key));'));
 assert.ok(ui.includes('const activeUnread=activeRows.filter(row=>row.unread>0).length;'));
 assert.ok(ui.includes('const unreadQuickTarget=unreadQuickTarget168(folder,activeUnread);'));
});
test('v292 unread shortcut stays available within expanded display tools and not in core search',()=>{
 assert.ok(start>ui.indexOf('    {toolsOpen290&&<View style={styles.toolsPanel290}'));
 assert.ok(start>ui.indexOf('    <View style={styles.searchWrap}>'));
 assert.ok(ui.includes('{toolsOpen290&&<View style={styles.toolsPanel290}'));
 assert.ok(end>start);
 assert.ok(action.includes('unreadQuickTarget!==null&&<Pressable'));
});
test('v168 one tap clears existing search so Unread is not accidentally blank',()=>{
 assert.ok(action.includes("setSearch('');setFolder(unreadQuickTarget);"));
});
test('v168 shortcut has a readable accessible title for both states',()=>{
 assert.ok(action.includes('accessibilityLabel={unreadQuickTarget===\'unread\''));
 assert.ok(action.includes("'Show all conversations'"));
 assert.ok(action.includes('Show ${activeUnread} unread conversation'));
});
test('v168 shortcut does not invent unread notifications or touch read markers',()=>{
 assert.ok(action.includes('Filters existing chats without changing unread counts'));
 for(const bad of ['markRead','onRead','setUnread','api(', 'fetch(', 'onRefresh(', 'AsyncStorage'])
  assert.ok(!action.includes(bad),bad);
});
test('v168 only the existing filter state changes on tap',()=>{
 const click=action.slice(action.indexOf('onPress={()=>{'),action.indexOf('}}',action.indexOf('onPress={()=>{'))+2);
 assert.ok(click.includes("setSearch('');setFolder(unreadQuickTarget);"));
 assert.ok(!click.includes('onOpenPrivate('));
 assert.ok(!click.includes('onOpenGroup('));
});
test('v168 shortcuts never expose message previews or hidden drafts',()=>{
 for(const bad of ['row.preview','row.content','draftVault','chatDraftVault','HIDDEN_PREVIEW105'])
  assert.ok(!action.includes(bad),bad);
});
test('v168 shortcut retains minimum 48pt hit area and existing palette',()=>{
 assert.ok(ui.includes('unreadQuick168:{minHeight:48'));
 assert.ok(ui.includes('unreadQuickActive168:{'));
 assert.ok(action.includes('styles.unreadQuickTitle168'));
 assert.ok(action.includes('styles.unreadQuickAction168'));
});
test('v168 still retains horizontal folders and original Unread tab',()=>{
 assert.ok(ui.includes("  {value:'unread',label:'Unread'}"));
 assert.ok(ui.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
 assert.ok(ui.includes('accessibilityRole="tab"'));
 assert.ok(ui.includes('accessibilityState={{selected:folder===item.value}}'));
});
test('v168 existing sort, pin, archive and account privacy stay intact',()=>{
 assert.ok(ui.includes('sortUnifiedChats103(rows,sortMode103)'));
 assert.ok(ui.includes('pinsLoadedFor101===accountId'));
 assert.ok(ui.includes('previewsHidden105=!previewReady105'));
 assert.ok(ui.includes('filterHiddenPreviewSearch105('));
});
test('v168 both TypeScript files parse cleanly after JSX change',()=>{
 for(const [name,text,kind] of [
  ['chatUnreadShortcut168.ts',source,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',ui,ts.ScriptKind.TSX]
 ]){
  const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
