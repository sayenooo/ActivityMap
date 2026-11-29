import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const app=read('../App.tsx');
const tabs=read('../BottomTabs.tsx');
const inbox=read('../UnifiedChatsPanel.tsx');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');

test('v178 dark Chats canvas is scoped to the chat tab, not Explore or Profile',()=>{
  assert.ok(app.includes("screen==='chats'&&styles.chatsScroll178"));
  assert.ok(app.includes("screen==='chats'&&styles.chatsContent178"));
  assert.ok(app.includes("dark178={screen==='chats'||screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile'}"));
  assert.ok(app.includes("screen!=='chats'&&screen!=='explore'&&screen!=='joined'&&screen!=='calendar'&&screen!=='organize'&&screen!=='profile'&&<Text style={styles.heading}>"));
  assert.ok(tabs.includes("dark178 = false"));
  assert.ok(tabs.includes("dark178&&styles.darkBar178"));
  assert.ok(tabs.includes("dark178&&active===tab.key&&styles.darkActiveTab178"));
  assert.ok(tabs.includes("active === tab.key")||tabs.includes("active===tab.key"));
});

test('v292 Direct inbox preserves authorized rows with newer accessible rounded conversation cards',()=>{
  assert.ok(inbox.includes("conversation:{flexDirection:'row',alignItems:'center',backgroundColor:'#19191F'"));
  assert.ok(inbox.includes("borderRadius:18,borderWidth:1,borderColor:'#2A2A34',minHeight:84"));
  assert.ok(inbox.includes("avatar:{width:50,height:50,borderRadius:25"));
  assert.ok(inbox.includes('page169.items.map(row=><View key={row.key}'));
  assert.ok(inbox.includes('filterUnifiedChats(sortedRows103,search,folder,archived)'));
  assert.ok(inbox.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
  assert.ok(inbox.includes('onOpenGroup(row.group)'));
  assert.ok(inbox.includes('onOpenPrivate(row.peer)'));
});

test('v178 inbox privacy, drafts, unread and account isolation are unchanged',()=>{
  assert.ok(inbox.includes('previewsHidden105=!previewReady105||'));
  assert.ok(inbox.includes('chatDraftVault106'));
  assert.ok(inbox.includes('scanDraftIndicators106(accountId,rows,chatDraftVault106)'));
  assert.ok(inbox.includes('unreadChatLabel171(row.unread)'));
  assert.ok(inbox.includes('pinStore.save(accountId,next)'));
  assert.ok(inbox.includes('archiveStore.save(accountId,next)'));
  assert.ok(inbox.includes('setSearch(\'\');setFolder(unreadQuickTarget)'));
});

test('v178 group chat remains a real read-only-safe messenger with one guarded send',()=>{
  assert.ok(group.includes("root:{flex:1,backgroundColor:'#121315'}"));
  assert.ok(group.includes("ownBubble:{backgroundColor:'#5754D9'"));
  assert.ok(group.includes("otherBubble:{backgroundColor:'#262830'"));
  assert.ok(group.includes('pin122=pinnedStrip122('));
  assert.ok(group.includes('onPress={sendSelectedReply}'));
  assert.ok(group.includes('disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}'));
  assert.ok(group.includes('submitBehavior="newline"'));
  assert.ok(group.includes('!membersOpen && (writable'));
  assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
  assert.ok(group.includes('Try gallery upload · beta'));
});

test('v178 private chat keeps its original authentication and send protections',()=>{
  assert.ok(dm.includes("root:{flex:1,backgroundColor:'#121315'}"));
  assert.ok(dm.includes("mine:{alignSelf:'flex-end',backgroundColor:'#525BE7'"));
  assert.ok(dm.includes("theirs:{alignSelf:'flex-start',backgroundColor:'#29292F'"));
  assert.ok(dm.includes('onPress={()=>void send()}'));
  assert.ok(dm.includes('sendLock.current=true'));
  assert.ok(dm.includes('replyUnavailable165'));
  assert.ok(dm.includes('onChangeText={changePrivateDraft130}'));
  assert.ok(dm.includes('onRead'));
});

test('v178 no visual change adds a chat API route or asserts fake online status',()=>{
  for(const source of [group,dm,inbox]){
    assert.ok(!source.includes('/api/v178'));
    assert.ok(!source.includes('isOnline:true'));
    assert.ok(!source.includes('requestForegroundPermissions'));
  }
});

test('v178 all changed TSX modules parse cleanly',()=>{
  for(const [name,source] of [
    ['App.tsx',app],['BottomTabs.tsx',tabs],['UnifiedChatsPanel.tsx',inbox],
    ['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm]
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
