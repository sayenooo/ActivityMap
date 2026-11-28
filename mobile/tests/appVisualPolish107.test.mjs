import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const tabs=read('../BottomTabs.tsx'),app=read('../App.tsx');

test('v107 visual nav preserves all five original routes',()=>{
 for(const key of ['explore','joined','chats','organize','profile'])
  assert.ok(tabs.includes("key: '"+key+"'"));
 assert.ok(tabs.includes('onPress={() => onSelect(tab.key)}'));
 assert.ok(tabs.includes('accessibilityRole="tab"'));
 assert.ok(tabs.includes('accessibilityState={{ selected: active === tab.key }}'));
});
test('v107 improved active tab selection is visible with a subtle rail',()=>{
 assert.ok(tabs.includes('activeRail107'));
 assert.ok(tabs.includes('inactiveRail107'));
 assert.ok(tabs.includes('active === tab.key && styles.activeTab'));
 assert.ok(tabs.includes('active !== tab.key&&styles.inactiveRail107'));
});
test('v107 unread and friendship badges are still server-derived',()=>{
 assert.ok(tabs.includes('friendRequestBadge(profileRequests)'));
 assert.ok(tabs.includes("tab.key === 'chats' ? totalUnread"));
 assert.ok(tabs.includes("tab.key === 'organize' ? organizerUnread"));
 assert.ok(tabs.includes("tab.key === 'joined' ? joinedUnread"));
 assert.ok(app.includes('totalUnread={combinedUnread}'));
});
test('v107 touch targets, color and responsive five-column layout',()=>{
 assert.ok(tabs.includes('minHeight:57'));
 assert.ok(tabs.includes('flex:1,minWidth:0'));
 assert.ok(tabs.includes('backgroundColor:AM108.primarySoft'));
 assert.ok(tabs.includes('gap:4'));
});
test('v107 Explore design harmonizes with chat moderation cards',()=>{
 assert.ok(app.includes('backgroundColor:AM108.canvas'));
 assert.match(app,/section:\s*\{[^}]*borderWidth:1,[^}]*borderRadius:18,[^}]*backgroundColor:'#fff'/);
 assert.ok(app.includes("backgroundColor:'#fff'"));
 assert.ok(app.includes('exploreHeading:'));
 assert.ok(app.includes('activeChip:'));
});
test('v107 original BottomTabs account-scoped render stays in App',()=>{
 assert.ok(app.includes("<BottomTabs active={screen==='calendar'?'joined':screen}"));
 assert.ok(app.includes('onSelect={next=>{profileChatOrigin329.current=null;setScreen(next);}}'));
 assert.ok(app.includes('joinedUnread={joinedUnread} organizerUnread={organizerUnread}'));
 assert.ok(app.includes('profileRequests={incomingFriendRequests}'));
});
test('v107 touched TSX source parses cleanly',()=>{
 for(const [name,source] of [['BottomTabs.tsx',tabs],['App.tsx',app]]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
