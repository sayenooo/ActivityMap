import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const group=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const section=group.slice(group.indexOf('    {groupOptionsOpen195&&(onLoadMembers||!!activityId)&&'),
  group.indexOf('    {/* v99 uses'));

test('v197 group options are a real overlay, not a scroll-moving inline tray',()=>{
  assert.ok(group.includes("groupOptionsOverlay197:{...StyleSheet.absoluteFillObject,zIndex:100,elevation:30"));
  assert.ok(group.includes("groupOptionsBackdrop197:{...StyleSheet.absoluteFillObject"));
  assert.ok(section.includes('style={styles.groupOptionsOverlay197}'));
  assert.ok(section.includes('style={styles.groupOptionsTray195}'));
  assert.ok(section.includes('accessibilityViewIsModal'));
  assert.ok(!section.includes('<Modal'),'no nested native sheet should race the existing photo modal');
  assert.ok(group.includes("justifyContent:'flex-end'"));
});

test('v197 overlay has dismissible backdrop, explicit close and Escape support',()=>{
  assert.ok(section.includes('onAccessibilityEscape={()=>setGroupOptionsOpen195(false)}'));
  assert.ok(section.includes('style={styles.groupOptionsBackdrop197}'));
  assert.ok(section.includes('accessibilityLabel="Close group options"'));
  assert.ok(section.includes('onPress={()=>setGroupOptionsOpen195(false)}'));
  assert.ok(section.includes('styles.groupOptionsClose197'));
  assert.ok(group.includes('groupOptionsClose197:{minWidth:44,minHeight:44'));
  assert.ok(group.includes('groupOptionsHandle197'));
});

test('v197 access-aware tools and navigation remain in place',()=>{
  for(const snippet of [
    'onLoadMembers && <Pressable',
    "accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}",
    'void openMembers();',
    'isForeground&&photoGridData189.length>0',
    'openGroupPhotoGrid190();',
    'accessibilityLabel="Group settings"',
    'setEditingSettings(groupSettings)',
    'setGroupOptionsOpen195(false)',
  ])assert.ok(section.includes(snippet),snippet);
  assert.ok(group.includes('useEffect(()=>{setGroupOptionsOpen195(false);},[activityId,userId,authToken]);'));
});

test('v197 opening or dismissing options changes no network authorization or sending',()=>{
  assert.ok(!section.includes('api('));
  assert.ok(!section.includes('fetch('));
  assert.ok(!section.includes('setMessages('));
  assert.ok(group.includes('onPress={sendSelectedReply}'));
  assert.ok(group.includes("const MEDIA_UPLOADS_PAUSED = true;"));
  assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
});

test('v197 modified native group chat parses as TSX',()=>{
  const source=ts.createSourceFile('ChatScreen.tsx',group,
    ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(source.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[]);
});
