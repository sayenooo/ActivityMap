import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {inboxActionLabel263,pinnedChatCue263} from '../chatRowAction263.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatRowAction263.ts');
const panel=read('../UnifiedChatsPanel.tsx');

test('v263 only an explicit, nonarchived pin receives a visible pin cue',()=>{
 assert.equal(pinnedChatCue263(true,false),true);
 assert.equal(pinnedChatCue263(true,true),false);
 assert.equal(pinnedChatCue263(false,false),false);
 assert.equal(pinnedChatCue263(false,true),false);
});
test('v263 malformed flags never invent a pinned state',()=>{
 for(const value of ['true',1,{},null,undefined])
  assert.equal(pinnedChatCue263(value,false),false);
});
test('v263 menu label describes real pinned state without performing mutation',()=>{
 assert.equal(inboxActionLabel263('Alex',true,false),'Chat actions: Alex · Pinned');
 assert.equal(inboxActionLabel263('Alex',false,false),'Chat actions: Alex');
 assert.equal(inboxActionLabel263('Alex',true,true),'Chat actions: Alex');
});
test('v263 menu label normalizes whitespace and direction overrides',()=>{
 assert.equal(inboxActionLabel263('  Alex\n\u202eRoot\u202c ',false,false),
  'Chat actions: Alex Root');
});
test('v263 long names cannot cause unbounded screen reader labels',()=>{
 const label=inboxActionLabel263('A'.repeat(2000),true,false);
 assert.ok(label.length<100);
 assert.ok(label.endsWith(' · Pinned'));
});
test('v263 long emoji names stay valid Unicode in screen reader labels',()=>{
 const label=inboxActionLabel263('🫶'.repeat(90),true,false);
 const visible=label.slice('Chat actions: '.length,-' · Pinned'.length);
 assert.equal(Array.from(visible).length,70);
 assert.equal(visible,'🫶'.repeat(70));
 assert.ok(!visible.includes('\uFFFD'));
});
test('v263 no display name produces neutral action label',()=>{
 assert.equal(inboxActionLabel263('',false,false),'Chat actions: conversation');
 assert.equal(inboxActionLabel263(null,false,false),'Chat actions: conversation');
});
test('v263 the row menu is always overflow, never a direct unpin gesture',()=>{
 const start=panel.indexOf('    {page169.items.map(row=><View key={row.key}');
 const end=panel.indexOf('    {visible.length>CHAT_INBOX_BATCH169',start);
 const cards=panel.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(cards.includes('onPress={()=>showActions(row)}'));
 assert.ok(cards.includes('accessibilityLabel={inboxActionLabel263(row.title,row.pinned,archivedSet.has(row.key))}'));
 assert.ok(cards.includes('style={styles.menuDots263}>⋮</Text>'));
 assert.ok(!cards.includes('onPress={()=>{if(row.pinned'));
 assert.ok(!cards.includes('onPress={()=>pin(row)}'));
});
test('v263 pin status is informational, never its own tap target',()=>{
 assert.ok(panel.includes('pinnedChatCue263(row.pinned,archivedSet.has(row.key))'));
 assert.ok(panel.includes('<Text accessibilityLabel="Pinned conversation" style={styles.pinnedMark263}>📌</Text>'));
 assert.ok(panel.includes("row.pinned?'Unpin chat':'Pin to top'"));
});
test('v263 original actions retain explicit pin, archive and mute choices',()=>{
 assert.ok(panel.includes('onPress:()=>pin(row)'));
 assert.ok(panel.includes("isArchived?'Unarchive chat':'Archive chat'"));
 assert.ok(panel.includes('onPress:()=>archive(row)'));
 assert.ok(panel.includes('onPress:()=>onToggleMute(row.key)'));
 assert.ok(panel.includes('onLongPress={()=>showActions(row)}'));
});
test('v263 loaded-state guard and action targets remain 44+pt',()=>{
 assert.ok(panel.includes('disabled={!pinsReady101||!archivedLoaded}'));
 assert.ok(panel.includes('pin:{paddingHorizontal:6,paddingVertical:9,minWidth:44,minHeight:48'));
 assert.ok(panel.includes('compactPin104:{minWidth:44,minHeight:44'));
});
test('v263 menu never infers delivery, seen, online or new permissions',()=>{
 for(const token of ['fetch(', 'api(', 'isOnline','delivered_at','read_at',
   'SecureStore','AsyncStorage','onRead('])
  assert.ok(!helper.includes(token),token);
 assert.ok(panel.includes("if(row.kind==='group')onOpenGroup(row.group);"));
 assert.ok(panel.includes('else onOpenPrivate(row.peer);'));
});
test('v263 source and UI parse as TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['chatRowAction263.ts',helper,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
