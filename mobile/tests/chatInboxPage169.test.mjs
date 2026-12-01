import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {CHAT_INBOX_BATCH169,visibleChatPage169,nextChatInboxLimit169}
  from '../chatInboxPage169.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../chatInboxPage169.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const app=read('../App.tsx');
const rows=Array.from({length:101},(_,i)=>({key:'chat-'+i,kind:i%2?'private':'group'}));

test('v169 first page mounts only 24 conversations',()=>{
 const page=visibleChatPage169(rows,CHAT_INBOX_BATCH169);
 assert.equal(page.items.length,24);
 assert.equal(page.remaining,77);
});
test('v169 first page preserves the first actual authorized row',()=>{
 assert.equal(visibleChatPage169(rows,24).items[0],rows[0]);
});
test('v169 first page keeps original server-sort order',()=>{
 assert.deepEqual(visibleChatPage169(rows,24).items.map(row=>row.key),
  rows.slice(0,24).map(row=>row.key));
});
test('v169 second page grows incrementally without dropping first rows',()=>{
 const count=nextChatInboxLimit169(24,rows.length);
 assert.equal(count,48);
 const page=visibleChatPage169(rows,count);
 assert.deepEqual(page.items,rows.slice(0,48));
 assert.equal(page.remaining,53);
});
test('v169 third page shows up to 72 without duplicating a row',()=>{
 const count=nextChatInboxLimit169(48,rows.length);
 assert.equal(count,72);
 const page=visibleChatPage169(rows,count);
 assert.equal(new Set(page.items.map(row=>row.key)).size,72);
});
test('v169 last partial page never fabricates an additional chat',()=>{
 const page=visibleChatPage169(rows,nextChatInboxLimit169(96,rows.length));
 assert.equal(page.items.length,101);
 assert.equal(page.remaining,0);
});
test('v169 exactly 24 conversations never show a more button',()=>{
 assert.equal(visibleChatPage169(rows.slice(0,24),24).remaining,0);
});
test('v169 exactly 25 conversations only offer one additional row',()=>{
 assert.equal(visibleChatPage169(rows.slice(0,25),24).remaining,1);
 assert.equal(nextChatInboxLimit169(24,25),25);
});
test('v169 empty inbox has no rows and no extra load',()=>{
 assert.deepEqual(visibleChatPage169([],24),{items:[],remaining:0});
});
test('v169 short inbox shows every row immediately',()=>{
 assert.deepEqual(visibleChatPage169(rows.slice(0,7),24),
  {items:rows.slice(0,7),remaining:0});
});
test('v169 pinned maximum of 20 chats fits entirely on first page',()=>{
 assert.equal(visibleChatPage169(rows.slice(0,20),24).remaining,0);
});
test('v169 all rows preserve object identity without copying private previews',()=>{
 const page=visibleChatPage169(rows,24);
 for(let i=0;i<page.items.length;i++)assert.equal(page.items[i],rows[i]);
});
test('v169 original authorized rows remain unchanged',()=>{
 const copy=rows.slice();
 visibleChatPage169(rows,48);
 assert.deepEqual(rows,copy);
});
test('v169 inputs cannot force an unbounded or malformed first page',()=>{
 for(const val of [undefined,null,'24',false,true,0,1,23,-24,NaN,Infinity,-Infinity,24.5,{}])
  assert.deepEqual(visibleChatPage169(rows,val),{items:[],remaining:0},String(val));
});
test('v169 invalid collections fail closed without throwing',()=>{
 for(const val of [undefined,null,{},'chat',42,true])
  assert.deepEqual(visibleChatPage169(val,24),{items:[],remaining:0});
});
test('v169 excessively large but safe limit never exceeds actual rows',()=>{
 const page=visibleChatPage169(rows,Number.MAX_SAFE_INTEGER);
 assert.equal(page.items.length,rows.length);
 assert.equal(page.remaining,0);
});
test('v169 Show more recovers from a malformed current page limit',()=>{
 for(const val of [undefined,null,NaN,-1,{},'24',Number.MAX_SAFE_INTEGER+1])
  assert.equal(nextChatInboxLimit169(val,101),24);
});
test('v169 Show more recovers from a malformed total',()=>{
 for(const val of [undefined,null,NaN,-1,{},'101',Infinity])
  assert.equal(nextChatInboxLimit169(48,val),24);
});
test('v169 Show more never decreases a valid displayed page',()=>{
 for(const n of [24,48,72,96,120])
  assert.ok(nextChatInboxLimit169(n,101)>=n||n>=101);
});
test('v169 high authorized counts still advance by only one batch',()=>{
 assert.equal(nextChatInboxLimit169(24,100000),48);
});
test('v169 no further server load is required to display another batch',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','setTimeout(', 'setInterval('])
  assert.ok(!source.includes(forbidden),forbidden);
});
test('v169 App already supplies parent vertical ScrollView',()=>{
 assert.match(app, /<ScrollView\s+ref=\{mainScrollRef\}\s+style=\{\[styles\.scroll,\s*screen==='chats'&&styles\.chatsScroll178(?:,|\])/);
 assert.equal((app.match(/<ScrollView\s+ref=\{mainScrollRef\}/g)||[]).length,1);
 assert.ok(app.includes("<UnifiedChatsPanel key={userId}"));
});
test('v169 inbox does not add a nested vertical FlatList',()=>{
 assert.ok(!panel.includes('<FlatList'));
 assert.ok(panel.includes('<ScrollView horizontal showsHorizontalScrollIndicator={false}'));
});
test('v169 only visible page rows are rendered as cards',()=>{
 assert.ok(panel.includes('{page169.items.map(row=><View key={row.key}'));
 assert.ok(!panel.includes('{visible.map(row=><View key={row.key}'));
});
test('v169 entire filtered result remains source of truth',()=>{
 assert.ok(panel.includes('visibleChatPage169(visible,visibleLimit169)'));
 assert.ok(panel.includes('nextChatInboxLimit169(current,visible.length)'));
});
test('v169 new chats do not change the 24-row initial rendering budget',()=>{
 assert.ok(panel.includes('useState(CHAT_INBOX_BATCH169)'));
 assert.ok(panel.includes('setVisibleLimit169(CHAT_INBOX_BATCH169);'));
});
test('v169 switching account, folder, search or sort resets the visible budget',()=>{
 assert.ok(panel.includes('},[accountId,folder,search,sortMode103]);'));
});
test('v169 extra row button only exists when a real remainder is present',()=>{
 assert.ok(panel.includes('{page169.remaining>0&&<Pressable'));
 assert.ok(panel.includes('styles.showMore169'));
});
test('v169 button performs one controlled local state increase',()=>{
 assert.ok(panel.includes('onPress={()=>setVisibleLimit169(current=>nextChatInboxLimit169(current,visible.length))}'));
});
test('v169 accessibility explains actual remaining rows',()=>{
 assert.ok(panel.includes('accessibilityRole="button"'));
 assert.ok(panel.includes('${page169.remaining} conversations remain in this filtered list'));
});
test('v169 minimum 48-point action remains usable on phones',()=>{
 assert.ok(panel.includes('showMore169:{minHeight:48'));
});
test('v169 Show-more label has honest batch and remaining counts',()=>{
 assert.ok(panel.includes('Math.min(CHAT_INBOX_BATCH169,page169.remaining)'));
 assert.ok(panel.includes('page169.remaining} remaining · No extra loading'));
});
test('v169 original pinned reorder remains usable for all 20 pinned rows',()=>{
 assert.ok(panel.includes("folder==='pinned'&&!search.trim()&&row.pinned"));
 assert.ok(panel.includes('reorderPin102(row,\'up\')'));
});
test('v169 original server-authorized inbox filter remains before pagination',()=>{
 assert.ok(panel.includes('filterHiddenPreviewSearch105('));
 assert.ok(panel.indexOf('filterHiddenPreviewSearch105(')<
  panel.indexOf('visibleChatPage169(visible,visibleLimit169)'));
});
test('v169 hidden message previews remain protected by existing privacy preference',()=>{
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('const previewsHidden105=!previewReady105'));
});
test('v169 no new data mutations or access checks in the view model',()=>{
 assert.ok(!source.includes('markRead('));
 assert.ok(!source.includes('onRead('));
 assert.ok(!source.includes('onOpenPrivate('));
 assert.ok(!source.includes('onOpenGroup('));
});
test('v169 existing unread shortcut, sort, drafts and archive remain',()=>{
 for(const token of ['unreadQuickTarget168(folder,activeUnread)',
  'sortUnifiedChats103(rows,sortMode103)',
  'draftsReady106','archivedSet','toggleArchived(previous,row.key)'])
  assert.ok(panel.includes(token),token);
});
test('v169 source and React Native TSX parse without syntax errors',()=>{
 for(const [name,text,kind] of [
   ['chatInboxPage169.ts',source,ts.ScriptKind.TS],
   ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
