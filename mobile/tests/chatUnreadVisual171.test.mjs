import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {isUnreadChat171,unreadChatLabel171} from '../chatUnreadVisual171.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../chatUnreadVisual171.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const rowsStart=panel.indexOf('    {page169.items.map(row=><View key={row.key}');
const rowsEnd=panel.indexOf('    {visible.length>CHAT_INBOX_BATCH169&&<Text',rowsStart);
const rows=panel.slice(rowsStart,rowsEnd);

test('v171 zero unread leaves the normal card design unchanged',()=>{
 assert.equal(isUnreadChat171(0),false);
 assert.equal(unreadChatLabel171(0),'');
});
test('v171 one confirmed unread message is accentable',()=>{
 assert.equal(isUnreadChat171(1),true);
});
test('v171 two confirmed unread messages are accentable',()=>{
 assert.equal(isUnreadChat171(2),true);
});
test('v171 exactly 99 unread messages remain accentable',()=>{
 assert.equal(isUnreadChat171(99),true);
});
test('v171 more than 99 unread messages remain accentable',()=>{
 assert.equal(isUnreadChat171(100),true);
});
test('v171 negative count cannot create a fake unread highlight',()=>{
 for(const value of [-1,-99])assert.equal(isUnreadChat171(value),false);
});
test('v171 nonnumeric values never create an unread highlight',()=>{
 for(const value of [null,undefined,'1','99+',true,false,[],{},new Date()])
  assert.equal(isUnreadChat171(value),false,String(value));
});
test('v171 fractions and nonfinite values are not verified unread counts',()=>{
 for(const value of [0.5,1.1,NaN,Infinity,-Infinity])
  assert.equal(isUnreadChat171(value),false,String(value));
});
test('v171 unsafe integers cannot create a fake unread highlight',()=>{
 assert.equal(isUnreadChat171(Number.MAX_SAFE_INTEGER+1),false);
});
test('v171 safe confirmed count remains a real unread indication',()=>{
 assert.equal(isUnreadChat171(Number.MAX_SAFE_INTEGER),true);
});
test('v171 one message uses singular correct screen-reader grammar',()=>{
 assert.equal(unreadChatLabel171(1),' · 1 unread message');
});
test('v171 two messages use plural screen-reader grammar',()=>{
 assert.equal(unreadChatLabel171(2),' · 2 unread messages');
});
test('v171 99 messages use exact screen-reader count',()=>{
 assert.equal(unreadChatLabel171(99),' · 99 unread messages');
});
test('v171 100 messages use honest 99+ capped screen-reader count',()=>{
 assert.equal(unreadChatLabel171(100),' · 99+ unread messages');
});
test('v171 large safe counts remain capped for short accessibility labels',()=>{
 assert.equal(unreadChatLabel171(100000),' · 99+ unread messages');
});
test('v171 malformed values are silent rather than exposing untrusted text',()=>{
 for(const value of [null,undefined,'secret message','5',true,{},-1,0,NaN,1.4])
  assert.equal(unreadChatLabel171(value),'',String(value));
});
test('v171 helper labels cannot contain message bodies or participant identity',()=>{
 const label=unreadChatLabel171(2);
 assert.equal(label.includes('message content'),false);
 assert.equal(label.includes('Sam'),false);
 assert.equal(label.includes('preview'),false);
});
test('v171 pure helpers do not mutate caller state',()=>{
 const immutable=Object.freeze({unread:3});
 assert.equal(isUnreadChat171(immutable.unread),true);
 assert.equal(unreadChatLabel171(immutable.unread),' · 3 unread messages');
 assert.equal(immutable.unread,3);
});
test('v171 pure helpers require no network, storage or new permissions',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','expo-location',
  'expo-notifications','setTimeout(', 'setInterval(', 'onRead(', 'setUnread('])
  assert.equal(source.includes(forbidden),false,forbidden);
});
test('v171 only actual server-authorized inbox rows are rendered',()=>{
 assert.ok(panel.includes('const rows=useMemo(()=>buildUnifiedChats(groups,directs,pinsReady101?pins:[])'));
 assert.ok(panel.includes('{page169.items.map(row=><View key={row.key}'));
});
test('v171 unread card visual is conditional on the verified count',()=>{
 assert.ok(rows.includes('isUnreadChat171(row.unread)&&styles.unreadConversation171'));
});
test('v171 zero-read cards keep original base and compact styles',()=>{
 assert.ok(rows.includes('styles.conversation,compact104&&styles.compactConversation104'));
});
test('v171 unread card accent uses Direct lavender contrast',()=>{
 assert.ok(panel.includes('unreadConversation171:{backgroundColor:'));
 assert.ok(panel.includes('borderLeftColor:'#C9A5FF''));
});
test('v171 unread title is more visible without altering its text',()=>{
 assert.ok(rows.includes('isUnreadChat171(row.unread)&&styles.unreadName171'));
 assert.ok(panel.includes('unreadName171:{color:'#FFFFFF''));
});
test('v171 unread previews are emphasized but do not bypass privacy',()=>{
 assert.ok(rows.includes('isUnreadChat171(row.unread)&&styles.unreadPreview171'));
 assert.ok(rows.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(rows.indexOf('isUnreadChat171(row.unread)&&styles.unreadPreview171')<
  rows.indexOf("previewsHidden105?HIDDEN_PREVIEW105"));
});
test('v171 invitation preview retains original priority and tint',()=>{
 assert.ok(rows.includes("&&styles.invitationPreview75,"));
 assert.ok(rows.includes("previewTone262(row)==='hidden'&&styles.hiddenPreview262]}"));
 assert.ok(rows.indexOf('styles.unreadPreview171')<rows.indexOf('styles.invitationPreview75'));
});
test('v171 accessibility label retains actual server-authorized name and kind',()=>{
 assert.ok(rows.includes("accessibilityLabel={`Open ${row.kind==='group'?'group':'private'} chat: ${row.title}${unreadChatLabel171(row.unread)}`}"));
});
test('v171 accessible label never uses raw message snippet',()=>{
 const begin=rows.indexOf('accessibilityLabel={`Open');
 const end=rows.indexOf('accessibilityHint=',begin);
 const portion=rows.slice(begin,end);
 assert.ok(portion.includes('unreadChatLabel171(row.unread)'));
 assert.ok(!portion.includes('row.preview'));
 assert.ok(!portion.includes('row.last_message'));
});
test('v171 long-press actions remain announced for accessibility',()=>{
 assert.ok(rows.includes('accessibilityHint="Double tap to open, long press for chat actions"'));
});
test('v171 tapping unread card still opens only its original authenticated conversation',()=>{
 assert.ok(rows.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
 assert.ok(panel.includes("if(row.kind==='group')onOpenGroup(row.group);"));
 assert.ok(panel.includes('else onOpenPrivate(row.peer);'));
});
test('v171 unread badge count and overflow remain unchanged',()=>{
 assert.ok(rows.includes("row.unread>0&&<View style={styles.badge}"));
 assert.ok(rows.includes("row.unread>99?'99+':row.unread"));
});
test('v171 pinned reorder and contextual actions remain independent of unread status',()=>{
 assert.ok(rows.includes("folder==='pinned'&&!search.trim()&&row.pinned"));
 assert.ok(rows.includes("onPress={()=>reorderPin102(row,'up')}"));
 assert.ok(rows.includes("onPress={()=>reorderPin102(row,'down')}"));
});
test('v171 hidden preview preference remains independent of unread highlight',()=>{
 assert.ok(panel.includes('previewsHidden105=!previewReady105'));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
});
test('v171 paginated and compact card modes still work',()=>{
 assert.ok(rows.includes('{page169.items.map(row=><View key={row.key}'));
 assert.ok(rows.includes('compact104&&styles.compactConversation104'));
 assert.ok(rows.includes('compact104&&styles.compactPreview104'));
});
test('v171 source and React Native TSX parse with no diagnostics',()=>{
 for(const [filename,body,kind] of [
  ['chatUnreadVisual171.ts',source,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX]
 ]){
  const tree=ts.createSourceFile(filename,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
