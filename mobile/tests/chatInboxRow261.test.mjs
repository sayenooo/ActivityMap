import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {compactInboxTime261,chatAvatarInitial261} from '../chatInboxRow261.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../chatInboxRow261.ts');
const panel=read('../UnifiedChatsPanel.tsx');
const base=new Date(2026,10,23,20,30,0);
const date=(year,month,day,hour=12,minute=0)=>
  new Date(year,month-1,day,hour,minute).toISOString();

test('v261 same local calendar day shows compact HH:mm instead of long date',()=>{
 assert.equal(compactInboxTime261(date(2026,11,23,9,4),base.getTime()),'09:04');
 assert.equal(compactInboxTime261(date(2026,11,23,20,30),base.getTime()),'20:30');
});
test('v261 previous local calendar day uses Yesterday across midnight',()=>{
 const midnight=new Date(2026,10,23,0,2);
 assert.equal(compactInboxTime261(date(2026,11,22,23,59),midnight.getTime()),'Yesterday');
});
test('v261 recent local days show weekday without repeated year',()=>{
 assert.equal(compactInboxTime261(date(2026,11,20),base.getTime()),'Fri');
 assert.equal(compactInboxTime261(date(2026,11,17),base.getTime()),'Tue');
});
test('v261 older dates use concise month and day with year when needed',()=>{
 assert.equal(compactInboxTime261(date(2026,11,14),base.getTime()),'Nov 14');
 assert.equal(compactInboxTime261(date(2025,11,23),base.getTime()),'Nov 23, 25');
});
test('v261 cross-year calendar Yesterday remains correct',()=>{
 const first=new Date(2027,0,1,0,1);
 assert.equal(compactInboxTime261(date(2026,12,31,23,58),first.getTime()),'Yesterday');
});
test('v261 a future local calendar date never appears as yesterday',()=>{
 assert.equal(compactInboxTime261(date(2026,11,24),base.getTime()),'Nov 24');
});
test('v261 missing or malformed source times do not invent a timestamp',()=>{
 for(const input of [null,undefined,'','not-a-date','     '])
   assert.equal(compactInboxTime261(input,base.getTime()),'');
 assert.equal(compactInboxTime261('2026-11-23T10:00:00Z',Number.NaN),'');
});
test('v261 avatar initials handle Unicode emoji, non-ASCII and whitespace',()=>{
 assert.equal(chatAvatarInitial261('  hello world '),'H');
 assert.equal(chatAvatarInitial261('🚀 launch'),'🚀');
 assert.equal(chatAvatarInitial261('민지'),'민');
 assert.equal(chatAvatarInitial261('  '),'•');
 assert.equal(chatAvatarInitial261(''),'•');
});
test('v261 helper never requests presence, stories, user profile or network data',()=>{
 for(const forbidden of ['fetch(', 'api(', 'isOnline','lastSeen','story_url',
   'SecureStore','AsyncStorage','expo-location','setInterval('])
  assert.equal(helper.includes(forbidden),false,forbidden);
});
test('v261 card remains authorized and visible preview obeys privacy',()=>{
 assert.ok(panel.includes('{page169.items.map(row=><View key={row.key}'));
 assert.ok(panel.includes('previewsHidden105?HIDDEN_PREVIEW105'));
 assert.ok(panel.includes('onPress={()=>open(row)} onLongPress={()=>showActions(row)}'));
 assert.ok(panel.includes('row.unread>99?\'99+\':row.unread'));
 assert.ok(panel.includes('isUnreadChat171(row.unread)&&styles.unreadConversation171'));
 assert.ok(panel.includes('draftSet106.has(row.key)'));
});
test('v261 card shows correct group/private badge and actual local time only',()=>{
 assert.ok(panel.includes("row.kind==='group'?'G':'DM'"));
 assert.ok(panel.includes('chatAvatarInitial261(row.title)'));
 assert.ok(panel.includes('compactInboxTime261(row.timestamp)'));
 assert.ok(panel.includes('unreadTime261'));
 assert.ok(panel.includes('avatarUnreadFrame261'));
 assert.ok(panel.includes('compactAvatarFrame261'));
 assert.ok(panel.includes('row.kind===\'group\'&&styles.groupAvatar'));
});
test('v261 compact and comfortable layouts still preserve touch targets',()=>{
 assert.ok(panel.includes('minHeight:84'));
 assert.ok(panel.includes('compactConversation104:{minHeight:66}'));
 assert.ok(panel.includes('pin:{paddingHorizontal:7,paddingVertical:12,minWidth:44,minHeight:48'));
 assert.ok(panel.includes('compact104&&styles.compactConversation104'));
 assert.ok(panel.includes('compact104&&styles.compactAvatar104'));
});
test('v261 new helper and modified inbox parse as TS and TSX',()=>{
 for(const [name,code,kind] of [
  ['chatInboxRow261.ts',helper,ts.ScriptKind.TS],
  ['UnifiedChatsPanel.tsx',panel,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
