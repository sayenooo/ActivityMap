import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupChatHeader98} from '../groupChatHeader98.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const header=read('../groupChatHeader98.ts');
const screen=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');

test('v98 active group header describes actual open conversation',()=>{
 assert.deepEqual(groupChatHeader98('ACTIVE',false,false,'',0,false),{
  subtitle:'Group chat · Messages open',
  titleHint:'View the server-verified participants in this activity',
 });
});
test('v98 read only state never advertises sending messages',()=>{
 assert.deepEqual(groupChatHeader98('READ_ONLY',false,false,'',30,false),{
  subtitle:'Group chat · Read only',
  titleHint:'View the server-verified participants in this activity',
 });
});
test('v98 malformed status does not pretend the chat is writable',()=>{
 for(const status of ['CLOSED','ACTIVE ','',null,undefined]){
  assert.equal(groupChatHeader98(status,false,false,'',1,false).subtitle,
    'Group chat · Status unavailable');
 }
});
test('v98 no member counts shown outside an opened authorized directory',()=>{
 assert.equal(groupChatHeader98('ACTIVE',false,false,'',89,false).subtitle,
   'Group chat · Messages open');
});
test('v98 still-loading directory displays no fabricated empty count',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,true,'',0,false).subtitle,
   'Loading people…');
});
test('v98 failed private lookup never displays 0 people',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,false,'Not authorized',0,false).subtitle,
   'People unavailable');
});
test('v98 a verified empty page reports zero rather than guessing participants',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,false,'',0,false).subtitle,
   '0 people shown');
});
test('v98 one verified directory person gets correct singular grammar',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,false,'',1,false).subtitle,
   '1 person shown');
});
test('v98 multiple verified directory people get plural grammar',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,false,'',18,false).subtitle,
   '18 people shown');
});
test('v98 100-member cap explicitly says shown, not total participants',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,false,'',100,false).subtitle,
   '100 people shown');
 assert.ok(!header.includes('total participants'));
});
test('v98 invalid member counts never become believable statistics',()=>{
 for(const n of [-1,101,NaN,Infinity,1.5,undefined,null]){
  assert.equal(groupChatHeader98('ACTIVE',true,false,'',n,false).subtitle,
    'People in this activity');
 }
});
test('v98 member profile state takes precedence over stale directory count',()=>{
 const value=groupChatHeader98('ACTIVE',true,false,'',37,true);
 assert.equal(value.subtitle,'Member profile');
 assert.equal(value.titleHint,'Return to the conversation');
});
test('v98 loading and error take precedence over cached directory count',()=>{
 assert.equal(groupChatHeader98('ACTIVE',true,true,'Unavailable',30,false).subtitle,
   'Loading people…');
 assert.equal(groupChatHeader98('ACTIVE',true,false,'Unavailable',30,false).subtitle,
   'People unavailable');
});
test('v98 title is an accessible single-tap entry to authorized group people',()=>{
 const part=screen.slice(screen.indexOf('{onLoadMembers ? <Pressable'),screen.indexOf('      {!membersOpen && <Pressable accessibilityRole="button"'));
 assert.ok(part.length>0);
 assert.ok(part.includes('accessibilityRole="button"'));
 assert.ok(part.includes('accessibilityHint={groupHeader98.titleHint}'));
 assert.ok(part.includes('setGroupOptionsOpen195(false)'));
 assert.ok(part.includes('if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); }'));
});
test('v98 a missing directory loader leaves noninteractive title, no fake access',()=>{
 const part=screen.slice(screen.indexOf('{onLoadMembers ? <Pressable'),screen.indexOf('      {!membersOpen && <Pressable accessibilityRole="button"'));
 assert.ok(part.includes(': <View style={styles.headerTitle98}>'));
 assert.equal((part.match(/<Pressable\b/g)||[]).length,1);
 assert.ok(part.includes('onLoadMembers ? <Pressable'));
});
test('v98 Members route remains accessible via group options',()=>{
 assert.ok(screen.includes("accessibilityLabel={membersOpen ? 'Back to messages' : 'View group members'}"));
 assert.ok(screen.includes("membersOpen?'Back to chat':'Members'"));
 assert.ok(screen.includes('if (membersOpen) closeMembers(); else { closeSearch(); void openMembers(); }'));
});
test('v98 header uses on-server verified directory result only after request',()=>{
 assert.ok(screen.includes('const result = await onLoadMembers()'));
 assert.match(screen,/if \(membersRequest\.current === generation&&\s*currentGroupSend202\(startedRevision214,memberOwner214\.current\)\)\s*setMembers\(result\);/);
 assert.ok(screen.includes('setMembersLoading(true)'));
 assert.ok(screen.includes('setMembersError('));
 assert.ok(screen.includes('groupChatHeader98(chat.status,membersOpen,membersLoading,'));
});
test('v98 human-readable subtitle replaces obsolete technical internal release',()=>{
 assert.ok(screen.includes('{groupHeader98.subtitle}'));
 assert.ok(!screen.includes("'v13.0 · tap to edit · hold to save'"));
 assert.ok(screen.includes('numberOfLines={1}>{groupHeader98.subtitle}</Text>'));
});
test('v98 touch target and title truncate safely on narrow iPhone',()=>{
 assert.ok(screen.includes('headerTitle98:{flex:1,minWidth:0,minHeight:44'));
 assert.ok(screen.includes('numberOfLines={1}>{title}</Text>'));
 assert.ok(screen.includes('numberOfLines={1}>{groupHeader98.subtitle}</Text>'));
});
test('v98 both actual group chat entry points keep authorized people directory',()=>{
 assert.ok(app.includes('onLoadMembers={() => api<ChatMember[]>'));
 assert.ok(joined.includes('onLoadMembers={() => request<ChatMember[]>'));
 assert.ok(app.includes('initialMembersOpen67={chatMembersIntent67}'));
});
test('v98 originals Back, Search, Settings and message Send remain unchanged',()=>{
 for(const label of ['accessibilityLabel={backAccessibilityLabel}',
  'accessibilityLabel="Group settings"',
  "'Search messages'",'accessibilityLabel="Send message"',
  'onPress={sendSelectedReply}',"chat.status === 'ACTIVE'"]){
  assert.ok(screen.includes(label),label);
 }
});
test('v98 close directory clears member data and does not erase messages',()=>{
 assert.ok(screen.includes('function closeMembers()'));
 assert.ok(screen.includes('setMembers([])'));
 assert.ok(screen.includes('setMemberQuery68('));
 assert.ok(screen.includes('setMembersOpen(false)'));
 assert.ok(screen.includes(' : <FlatList'));
});
test('v98 header model does not fetch, guess, persist or grant access',()=>{
 for(const forbidden of ['fetch(', 'api(', 'axios','SecureStore','AsyncStorage',
  '/members','/messages','setInterval(','expo-location',
  'activity.capacity','activity?.capacity'])
  assert.ok(!header.includes(forbidden),forbidden);
});
test('v98 JSX and pure helper parse without syntax diagnostics',()=>{
 for(const [name,source,kind] of [
  ['groupChatHeader98.ts',header,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,'\n')),[],name);
 }
});
