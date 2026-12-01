import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const screen=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const header=screen.slice(screen.indexOf('    <View style={styles.header}>'),
  screen.indexOf('    {/* v99 uses'));
const rows=screen.slice(screen.indexOf('    </ScrollView> : <FlatList'),
  screen.indexOf('    <MessageActionPopover180'));

test('v195 the group header has two focused actions instead of four crowded buttons',()=>{
  assert.ok(header.includes("accessibilityLabel={searchOpen ? 'Close message search' : 'Search messages'}"));
  assert.ok(header.includes("accessibilityLabel={groupOptionsOpen195?'Close group options':'More group options'}"));
  assert.ok(header.includes("groupOptionsOpen195&&(onLoadMembers||!!activityId)"));
  assert.ok(header.includes("accessibilityState={{expanded:groupOptionsOpen195}}"));
  assert.ok(header.includes("setGroupOptionsOpen195(false)"));
});

test('v195 real group member, photo, and settings controls remain reachable',()=>{
  for(const key of ['View group members','Browse shared group photos',
    'Group settings','openGroupPhotoGrid190();','void openMembers();',
    'setSettingsOpen(value=>!value)','setEditingSettings(groupSettings)'])
    assert.ok(header.includes(key),key);
  assert.ok(header.includes('photoGridData189.length>0'));
  assert.ok(header.includes('isForeground'));
  assert.ok(header.includes('onLoadMembers && <Pressable'));
  assert.ok(header.includes('!!activityId && !membersOpen'));
});

test('v195 options close on account or activity switch',()=>{
  assert.ok(screen.includes('useEffect(()=>{setGroupOptionsOpen195(false);},[activityId,userId,authToken]);'));
  assert.ok(header.includes('setGroupOptionsOpen195(value=>!value)'));
  assert.ok(header.includes('setGroupOptionsOpen195(false);openGroupPhotoGrid190()'));
});

test('v195 messages have their own palette and authenticated sender shortcuts',()=>{
  for(const snippet of [
    "ownBubble:{backgroundColor:'#5754D9'",
    "otherBubble:{backgroundColor:'#262830'",
    "list:{flex:1,backgroundColor:'#101116'",
    'styles.senderMiniAvatar195','chatAvatarInitials121(getSenderName(item))',
    'accessibilityLabel={`View member profile: ${getSenderName(item)}`}',
  ])assert.ok(screen.includes(snippet),snippet);
  assert.ok(rows.includes('getSenderName(item)'));
  assert.ok(rows.includes('groupChrome136[index]'));
});

test('v195 composer preserves one real send and prior message safety',()=>{
  assert.ok(screen.includes("composer:{flexDirection:'row',alignItems:'flex-end'"));
  assert.ok(screen.includes("send:{backgroundColor:'#7677FF'"));
  assert.ok(screen.includes("messageInput:{flex:1,minWidth:0,minHeight:48"));
  for(const required of [
    'onPress={sendSelectedReply}',
    'disabled={!draftReady250 || draftError250 || busy || !composerValue243.trim() || composerValue243.trim().length>CHAT_TEXT_LIMIT130 || replyUnavailable200}',
    'keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined',
    'onPress={() => void reactToMessage(item.id, reaction.emoji)}',
    'onPress={() => {',
    'onLongPress={event => {',
    'MEDIA_UPLOADS_PAUSED = true;',
    "chat.status === 'ACTIVE'",
  ])assert.ok(screen.includes(required),required);
});

test('v195 group visuals require no invented presence, API paths or permissions',()=>{
  for(const disallowed of ['isOnline:true','/api/v195','requestForegroundPermissions'])
    assert.ok(!screen.includes(disallowed),disallowed);
  const syntax=ts.createSourceFile('ChatScreen.tsx',screen,
    ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(syntax.parseDiagnostics.map(e=>
    ts.flattenDiagnosticMessageText(e.messageText,' ')),[]);
});
