import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {REACTION_EMOJIS} from '../chatMedia.ts';
import {reactionChoice139} from '../reactionChoice139.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const helper=read('../reactionChoice139.ts');
const react=(emoji,count=1,mine=false)=>({emoji,count,mine});

test('v139 supports exactly the six existing server-allowed emoji',()=>{
 assert.deepEqual([...REACTION_EMOJIS],['❤️','😂','👍','🔥','😮','😢']);
 for(const emoji of REACTION_EMOJIS){
  const option=reactionChoice139([],emoji,'group');
  assert.equal(option.selected,false);
  assert.equal(option.count,0);
  assert.ok(option.label.includes(emoji));
 }
});
test('v139 empty group reactions offer Add, never Remove',()=>{
 assert.deepEqual(reactionChoice139([],'❤️','group'),{
  selected:false,count:0,label:'Add ❤️ reaction to group message',
 });
});
test('v139 selected group emoji offers its real toggle-off action',()=>{
 assert.deepEqual(reactionChoice139([react('🔥',3,true)],'🔥','group'),{
  selected:true,count:3,label:'Remove your 🔥 reaction from group message · 3 total',
 });
});
test('v139 existing others reaction shows total without claiming ownership',()=>{
 assert.deepEqual(reactionChoice139([react('👍',8,false)],'👍','group'),{
  selected:false,count:8,label:'Add 👍 reaction to group message · 8 total',
 });
});
test('v139 selected private emoji offers its real toggle-off action',()=>{
 assert.deepEqual(reactionChoice139([react('❤️',1,true)],'❤️','private'),{
  selected:true,count:1,label:'Remove your ❤️ reaction from private message · 1 total',
 });
});
test('v139 unselected private emoji offers Add',()=>{
 assert.deepEqual(reactionChoice139([react('😂',2,false)],'😂','private'),{
  selected:false,count:2,label:'Add 😂 reaction to private message · 2 total',
 });
});
test('v139 selected state applies only to matching emoji',()=>{
 const rows=[react('❤️',3,true),react('😮',7,false)];
 assert.equal(reactionChoice139(rows,'❤️','group').selected,true);
 assert.equal(reactionChoice139(rows,'😮','group').selected,false);
 assert.equal(reactionChoice139(rows,'👍','group').selected,false);
});
test('v139 strict mine must be exactly true',()=>{
 for(const mine of [false,null,undefined,1,'true',{},[]]){
  assert.equal(reactionChoice139([{emoji:'❤️',count:2,mine}],'❤️','private').selected,false);
 }
});
test('v139 zero or invalid counts never look verified',()=>{
 for(const count of [0,-1,1.5,NaN,Infinity,-Infinity,null,undefined,'4',{},[]]){
  const option=reactionChoice139([{emoji:'❤️',count,mine:true}],'❤️','group');
  assert.equal(option.count,0);
  assert.equal(option.selected,false);
  assert.ok(!option.label.includes('total'));
 }
});
test('v139 very large and unsafe counts cannot become counters',()=>{
 for(const count of [1000001,Number.MAX_SAFE_INTEGER,1e20]){
  assert.equal(reactionChoice139([{emoji:'❤️',count,mine:true}],'❤️','private').count,0);
 }
});
test('v139 exact maximum 1000000 is accepted without inventing rounding',()=>{
 assert.equal(reactionChoice139([react('❤️',1000000,true)],'❤️','group').count,1000000);
});
test('v139 malformed reaction summaries fail closed',()=>{
 for(const rows of [null,undefined,'❤️',42,{},true]){
  const item=reactionChoice139(rows,'❤️','group');
  assert.equal(item.selected,false);
  assert.equal(item.count,0);
 }
});
test('v139 oversized reaction arrays fail closed',()=>{
 const rows=Array.from({length:8},()=>react('❤️',4,true));
 assert.equal(reactionChoice139(rows,'❤️','private').selected,false);
 assert.equal(reactionChoice139(rows,'❤️','private').count,0);
});
test('v139 malformed reaction entries are safely ignored',()=>{
 const rows=[null,42,{},react('👍',2,true)];
 assert.equal(reactionChoice139(rows,'👍','private').count,2);
 assert.equal(reactionChoice139(rows,'😢','private').count,0);
});
test('v139 unknown emojis cannot fake valid reactions',()=>{
 for(const emoji of [null,undefined,'',123,{},[], '🪄','❤️❤️']){
  assert.deepEqual(reactionChoice139([react('❤️',9,true)],emoji,'group'),{
   selected:false,count:0,label:'Unavailable reaction',
  });
 }
});
test('v139 group and private labels never confuse conversation scopes',()=>{
 assert.ok(reactionChoice139([],'❤️','group').label.includes('group message'));
 assert.ok(reactionChoice139([],'❤️','private').label.includes('private message'));
});
test('v139 malformed scope does not expose private actor information',()=>{
 assert.equal(reactionChoice139([],'❤️','unexpected').label,'Add ❤️ reaction to group message');
});
test('v139 helper is pure and preserves server reaction arrays',()=>{
 const rows=[react('😂',4,true),react('❤️',2,false)];
 const before=JSON.stringify(rows);
 assert.deepEqual(reactionChoice139(rows,'😂','private'),reactionChoice139(rows,'😂','private'));
 assert.equal(JSON.stringify(rows),before);
});
test('v139 group picker uses verified row reactions and selected metadata',()=>{
 assert.ok(group.includes("reactionChoice139(item.reactions,emoji,'group')"));
 assert.ok(group.includes('accessibilityLabel={option139.label}'));
 assert.ok(group.includes('accessibilityState={{selected:option139.selected'));
 assert.ok(group.includes('option139.selected&&styles.reactionPicked139'));
});
test('v139 private picker uses verified row reactions and selected metadata',()=>{
 assert.ok(dm.includes("reactionChoice139(selectedMessage.reactions,emoji,'private')"));
 assert.ok(dm.includes('accessibilityLabel={option139.label}'));
 assert.ok(dm.includes('accessibilityState={{selected:option139.selected'));
 assert.ok(dm.includes('option139.selected&&styles.reactionPicked139'));
});
test('v139 picker gives selected check and confirmed total without fake counts',()=>{
 for(const screen of [group,dm]){
  assert.ok(screen.includes("{option139.count>0&&<Text style={styles.reactionMeta139}>"));
  assert.ok(screen.includes("{option139.selected?'✓ ':''}{option139.count>99?'99+':option139.count}"));
  assert.ok(screen.includes("reactionPicked139:{borderWidth:1.5,borderColor:AM108.primary"));
 }
});
test('v139 existing six emoji pickers still call original authorized reaction handlers',()=>{
 assert.ok(group.includes('REACTION_EMOJIS.map(emoji => {'));
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, emoji)}'));
 assert.ok(dm.includes('REACTION_EMOJIS.map(emoji=>{'));
 assert.ok(dm.includes('onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}'));
});
test('v139 group picker cannot send while another reaction is in flight',()=>{
 assert.ok(group.includes('disabled={!onReact||reactionBusyId128!==null||!!item.deleted_at}'));
 assert.ok(group.includes('quickHeartAllowed128(messages.find(item=>item.id===messageId))'));
 assert.ok(group.includes('reactionLock128.current=true;'));
});
test('v139 DM picker retains original request lock and deletion guard',()=>{
 assert.ok(dm.includes('disabled={!!reactionBusyId}'));
 assert.ok(dm.includes('if(!isForeground||message.deleted_at||reactionLock.current'));
 assert.ok(dm.includes('reactionLock.current=true;'));
});
test('v139 primary Reply Copy Forward Edit and collapsed dangerous actions remain',()=>{
 for(const label of ['Reply to selected message','Copy group message','Forward group message','Edit own group message'])
  assert.ok(group.includes(label));
 for(const label of ['Reply to private message','Copy private message','Forward private message','Edit own private message'])
  assert.ok(dm.includes(label));
 assert.ok(group.includes('moreGroupActions129&&<View style={styles.actionExtraGrid129}>'));
 assert.ok(dm.includes('morePrivateActions129&&<View style={styles.actionExtras129}>'));
});
test('v139 no media uploads, new native modules, API endpoints, or chat writes in helper',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage','setMessages(', 'onReact(', 'onSend(', 'setTimeout('])
  assert.ok(!helper.includes(forbidden),forbidden);
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
});
test('v139 source helper and edited chat screens remain valid TypeScript and TSX',()=>{
 for(const [filename,source,kind] of [
  ['reactionChoice139.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const file=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
