import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const inbox=readFileSync(new URL('../UnifiedChatsPanel.tsx',import.meta.url),'utf8');
function region(first,last){
  const start=inbox.indexOf(first);
  const end=inbox.indexOf(last,start+first.length);
  assert.ok(start>=0&&end>start,`Missing inbox section: ${first}`);
  return inbox.slice(start,end);
}

test('v290 defaults to message-first inbox instead of showing all advanced controls',()=>{
  const core=region('    <View style={styles.header}>',
    '    {toolsOpen290&&<View style={styles.toolsPanel290}');
  assert.ok(core.includes('>Messages</Text>'));
  assert.ok(core.includes('accessibilityLabel="Open Saved Messages"'));
  assert.ok(core.includes('accessibilityLabel="Search all conversations"'));
  assert.ok(!core.includes('Show chat message previews'));
  assert.ok(!core.includes('Sort chats:'));
  assert.ok(!core.includes('Refresh all chats'));
  assert.ok(inbox.includes("accountId,open:false"));
  assert.ok(inbox.includes('{toolsOpen290&&<View style={styles.toolsPanel290}'));
  assert.ok(inbox.includes('peopleSection193'));
  assert.ok(inbox.includes('page169.items.map(row=><View key={row.key}'));
});

test('v290 secondary display preferences and refresh remain reachable in one accessible tray',()=>{
  const advanced=region('    {toolsOpen290&&<View style={styles.toolsPanel290}',
    '    {searchReady172&&!!searchSummary172');
  for(const needed of ['Refresh all chats','Show chat message previews',
    'Hide chat message previews','Switch to compact chat list',
    'Switch to comfortable chat list','Sort chats:',
    'unreadQuickTarget!==null'])
    assert.ok(advanced.includes(needed),needed);
  assert.ok(inbox.includes("accessibilityLabel={toolsOpen290?'Hide chat display controls':'Show chat display controls'}"));
  assert.ok(inbox.includes('accessibilityState={{expanded:toolsOpen290}}'));
  assert.ok(inbox.includes('toolsToggle290:{minHeight:44,minWidth:44'));
  assert.ok(inbox.includes('sortChoice103:{minHeight:44'));
});

test('v290 tools state belongs to the signed-in account and closes when Search is focused',()=>{
  assert.ok(inbox.includes('toolsState290.accountId===accountId&&toolsState290.open'));
  assert.ok(inbox.includes('useEffect(()=>{setToolsState290({accountId,open:false});},[accountId]);'));
  assert.ok(inbox.includes('open:current.accountId===accountId?!current.open:true'));
  assert.ok(inbox.includes('onFocus={()=>setToolsState290({accountId,open:false})}'));
});

test('v290 personal data remains sourced from the authorized inbox and preview privacy is intact',()=>{
  for(const needed of ['buildUnifiedChats(groups,directs,pinsReady101?pins:[])',
    'filterHiddenPreviewSearch105(','previewsHidden105?HIDDEN_PREVIEW105',
    'chatDraftVault106','scanDraftIndicators106(accountId,rows,chatDraftVault106)',
    'onPress={()=>open(person)}','onPress={()=>open(row)} onLongPress={()=>showActions(row)}',
    'secondaryInboxFolders260(folders).map(renderFolder260)',
    'onPress={onRefresh}','onPress={onOpenSaved}'])
    assert.ok(inbox.includes(needed),needed);
  assert.ok(!inbox.includes('isOnline:true'));
  assert.ok(!inbox.includes('SUPABASE_SERVICE_ROLE'));
});

test('v290 person avatar initials support Korean names and emoji',()=>{
  assert.ok(inbox.includes('{chatAvatarInitial261(person.title)}'));
  assert.ok(!inbox.includes('person.title.trim().charAt(0)'));
});

test('v290 actual Inbox TSX parses without diagnostics',()=>{
  const file=ts.createSourceFile('UnifiedChatsPanel.tsx',inbox,
    ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(file.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
