import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {CHAT_INBOX_BATCH169,canCollapseChatPage170,visibleChatPage169,
 nextChatInboxLimit169} from '../chatInboxPage169.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../chatInboxPage169.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const app=read('../App.tsx');
const rows=Array.from({length:101},(_,i)=>({key:'authorized-'+i,unread:i%5===0?1:0}));
const buttonStart=panel.indexOf('    {canCollapse170&&<Pressable');
const buttonEnd=panel.indexOf('    <Text style={styles.foot}>',buttonStart);
const button=panel.slice(buttonStart,buttonEnd);

test('v170 first 24 chats never show a redundant collapse action',()=>{
 assert.equal(canCollapseChatPage170(24),false);
});
test('v170 an empty list cannot show collapse',()=>{
 assert.equal(canCollapseChatPage170(0),false);
});
test('v170 a single extra loaded chat enables a collapse',()=>{
 assert.equal(canCollapseChatPage170(25),true);
});
test('v170 48 mounted chats enable a collapse',()=>{
 assert.equal(canCollapseChatPage170(48),true);
});
test('v170 100 mounted chats enable a collapse',()=>{
 assert.equal(canCollapseChatPage170(100),true);
});
test('v170 exactly full initial page remains collapsed',()=>{
 const page=visibleChatPage169(rows,CHAT_INBOX_BATCH169);
 assert.equal(canCollapseChatPage170(page.items.length),false);
});
test('v170 after Show more the list can collapse',()=>{
 const page=visibleChatPage169(rows,nextChatInboxLimit169(24,101));
 assert.equal(page.items.length,48);
 assert.equal(canCollapseChatPage170(page.items.length),true);
});
test('v170 after collapsing to first 24 existing data is not lost',()=>{
 const expanded=visibleChatPage169(rows,72);
 const collapsed=visibleChatPage169(rows,CHAT_INBOX_BATCH169);
 assert.equal(expanded.items.length,72);
 assert.deepEqual(collapsed.items,rows.slice(0,24));
 assert.equal(collapsed.remaining,77);
});
test('v170 only a partial second page still enables collapse',()=>{
 const page=visibleChatPage169(rows.slice(0,25),48);
 assert.equal(canCollapseChatPage170(page.items.length),true);
});
test('v170 empty filtered results cannot show an old collapse button',()=>{
 assert.equal(canCollapseChatPage170(visibleChatPage169([],96).items.length),false);
});
test('v170 fewer filtered results cannot show stale collapse',()=>{
 assert.equal(canCollapseChatPage170(visibleChatPage169(rows.slice(0,7),96).items.length),false);
});
test('v170 pinned chats maximum fits without redundant collapse',()=>{
 assert.equal(canCollapseChatPage170(20),false);
});
test('v170 malformed rendered counters fail closed',()=>{
 for(const n of [undefined,null,'25',true,false,[],{},NaN,Infinity,-Infinity,24.5,25.5,-25])
  assert.equal(canCollapseChatPage170(n),false,String(n));
});
test('v170 out-of-safe-integer page count cannot show collapse',()=>{
 assert.equal(canCollapseChatPage170(Number.MAX_SAFE_INTEGER+1),false);
});
test('v170 exact safe huge count still recognized as expanded',()=>{
 assert.equal(canCollapseChatPage170(Number.MAX_SAFE_INTEGER),true);
});
test('v170 eligibility helper does not modify any list',()=>{
 const frozen=Object.freeze([...rows]);
 assert.equal(canCollapseChatPage170(48),true);
 assert.deepEqual(frozen,rows);
});
test('v170 helpers never initiate network, persistent storage or read receipts',()=>{
 for(const bad of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
  'setTimeout(', 'setInterval(', 'onRead(', 'markRead(', 'setMessages('])
  assert.equal(helper.includes(bad),false,bad);
});
test('v170 app already uses one parent vertical ScrollView',()=>{
 assert.match(app, /<ScrollView\s+ref=\{mainScrollRef\}\s+style=\{\[styles\.scroll,\s*screen==='chats'&&styles\.chatsScroll178(?:,|\])/);
 assert.equal((app.match(/<ScrollView\s+ref=\{mainScrollRef\}/g)||[]).length,1);
 assert.ok(app.includes('<UnifiedChatsPanel key={userId}'));
});
test('v170 App wires collapse to existing parent ScrollView instead of a new scroll',()=>{
 assert.ok(app.includes('onScrollToTop170={()=>mainScrollRef.current?.scrollTo({y:0,animated:true})}'));
 assert.ok(panel.includes('onScrollToTop170:()=>void;'));
});
test('v170 only mounted rows decide whether collapse appears',()=>{
 assert.ok(panel.includes('const canCollapse170=canCollapseChatPage170(page169.items.length);'));
 assert.ok(!panel.includes('canCollapseChatPage170(visible.length)'));
});
test('v170 control is shown only when more than 24 are mounted',()=>{
 assert.ok(buttonStart>0&&buttonEnd>buttonStart);
 assert.ok(button.includes('{canCollapse170&&<Pressable'));
});
test('v170 collapse scrolls before dropping native rows',()=>{
 const scroll=button.indexOf('onScrollToTop170();');
 const reset=button.indexOf('setVisibleLimit169(CHAT_INBOX_BATCH169);');
 assert.ok(scroll>=0&&reset>scroll);
});
test('v170 return action does not clear filters, switch tabs or mutate messages',()=>{
 for(const bad of ['setFolder(', 'setSearch(', 'onRefresh(', 'onOpenPrivate(',
  'onOpenGroup(', 'markRead(', 'api(', 'SecureStore'])
  assert.equal(button.includes(bad),false,bad);
});
test('v170 collapse keeps the current full filtered results available',()=>{
 assert.ok(panel.includes('visibleChatPage169(visible,visibleLimit169)'));
 assert.ok(button.includes('setVisibleLimit169(CHAT_INBOX_BATCH169);'));
});
test('v170 both collapse and Show more actions remain independent',()=>{
 assert.ok(panel.includes('{page169.remaining>0&&<Pressable'));
 assert.ok(panel.includes('onPress={()=>setVisibleLimit169(current=>nextChatInboxLimit169(current,visible.length))}'));
 assert.ok(button.includes('onPress={()=>{'));
});
test('v170 return action is labelled for assistive technologies',()=>{
 assert.ok(button.includes('accessibilityRole="button"'));
 assert.ok(button.includes('accessibilityLabel="Back to Chats top and show first 24 conversations"'));
 assert.ok(button.includes('without changing read status'));
});
test('v170 collapse target has at least 48 points of touch height',()=>{
 assert.ok(panel.includes('collapseChats170:{minHeight:48'));
});
test('v170 page progress is based on actual visible rows and complete filtered total',()=>{
 assert.ok(panel.includes('Showing {page169.items.length} of {visible.length} conversations'));
 assert.ok(panel.includes('visible.length>CHAT_INBOX_BATCH169&&<Text accessibilityLiveRegion="polite"'));
});
test('v170 progress does not expose hidden previews or message bodies',()=>{
 const start=panel.indexOf('{visible.length>CHAT_INBOX_BATCH169&&<Text');
 const end=panel.indexOf('{page169.remaining>0&&<Pressable',start);
 const progress=panel.slice(start,end);
 for(const bad of ['row.preview','row.content','message.body','chatDraftVault'])
  assert.equal(progress.includes(bad),false,bad);
});
test('v170 collapsed view retains real unread quick switch',()=>{
 assert.ok(panel.includes('unreadQuickTarget168(folder,activeUnread)'));
 assert.ok(panel.includes('setSearch(\'\');setFolder(unreadQuickTarget);'));
});
test('v170 existing filters and hidden preview privacy remain',()=>{
 assert.ok(panel.includes('filterHiddenPreviewSearch105('));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('sortUnifiedChats103(rows,sortMode103)'));
});
test('v170 original pinned reorder actions stay mounted and authorized',()=>{
 assert.ok(panel.includes('reorderPin102(row,\'up\')'));
 assert.ok(panel.includes('reorderPin102(row,\'down\')'));
 assert.ok(panel.includes('folder===\'pinned\'&&!search.trim()&&row.pinned'));
});
test('v170 App, panel and model remain TypeScript/TSX parseable',()=>{
 for(const [name,source,kind] of [
  ['chatInboxPage169.ts',helper,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
