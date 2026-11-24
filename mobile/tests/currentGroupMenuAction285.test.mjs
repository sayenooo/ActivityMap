import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentGroupMenuAction285} from '../currentGroupMenuAction285.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../currentGroupMenuAction285.ts');
const screen=read('../ChatScreen.tsx');
const scope='activity|account|token|foreground';
const row=(id='m1',other={})=>({
 id,sender_id:'account',sent_at:'2026-11-23T12:00:00Z',
 content:'Old body',deleted_at:null,...other,
});
const ticket=(id='m1',rev=4)=>({scope,revision:rev,messageId:id});
function active(requested=row(),loaded=[row()],selected=ticket(),
  committedTicket=selected,currentScope=scope,revision=4,foreground=true){
 const committed={scope:currentScope,revision,ticket:committedTicket,
   rows:new Map(loaded.map(x=>[x.id,x]))};
 return currentGroupMenuAction285(
  requested,committed,currentScope,revision,selected,foreground);
}

test('v285 current selected menu permits canonical loaded message',()=>{
 const selected=row(),now=row();
 assert.strictEqual(active(selected,[now]),now);
});
test('v285 edited text and reaction count use current loaded server row',()=>{
 const old=row(),fresh=row('m1',{content:'Edited now',
   reactions:[{emoji:'❤️',count:2,mine:false}]});
 assert.strictEqual(active(old,[fresh]),fresh);
 assert.equal(active(old,[fresh])?.content,'Edited now');
});
test('v285 deleted or evicted messages cannot be copied or forwarded',()=>{
 assert.equal(active(row(),[row('m1',{deleted_at:'2026-11-23T12:05:00Z'})]),null);
 assert.equal(active(row(),[row('m2')]),null);
 assert.equal(active(row(),[]),null);
});
test('v285 second longpress for same message invalidates old menu callbacks',()=>{
 const old=ticket(),newer=ticket();
 assert.notStrictEqual(old,newer);
 assert.equal(active(row(),[row()],old,newer),null);
});
test('v285 another message selection cannot reuse original menu ticket',()=>{
 const own=ticket('m2');
 assert.equal(active(row(),[row()],own,own),null);
});
test('v285 current group must be exactly the ticket group/account/token',()=>{
 const old=ticket();
 for(const other of [
   'another|account|token|foreground',
   'activity|another|token|foreground',
   'activity|account|newtoken|foreground',
   'activity|account|token|background']){
  assert.equal(active(row(),[row()],old,old,other),null);
 }
});
test('v285 group A B A revision prevents an old callback to same group',()=>{
 const old=ticket('m1',4);
 assert.equal(active(row(),[row()],old,old,scope,6),null);
});
test('v285 stale committed revision fails even if request revision appears current',()=>{
 const old=ticket();
 assert.equal(currentGroupMenuAction285(row(),{
   scope,revision:5,ticket:old,rows:new Map([['m1',row()]])
 },scope,4,old,true),null);
});
test('v285 a malformed current revision cannot grant access',()=>{
 const old=ticket();
 for(const bad of [-1,1.5,NaN,Infinity,'4',null,undefined]){
  assert.equal(currentGroupMenuAction285(row(),{
   scope,revision:bad,ticket:old,rows:new Map([['m1',row()]])
  },scope,bad,old,true),null);
 }
});
test('v285 stale menu ticket with malformed revision is never accepted',()=>{
 for(const bad of [-1,1.5,NaN,Infinity,'4',null,undefined]){
  const old={...ticket(),revision:bad};
  assert.equal(currentGroupMenuAction285(row(),{
   scope,revision:4,ticket:old,rows:new Map([['m1',row()]])
  },scope,4,old,true),null);
 }
});
test('v285 background or malformed foreground cannot authorize copied text',()=>{
 const own=ticket();
 for(const bad of [false,0,1,'true',null,undefined,[],{}]){
  assert.equal(currentGroupMenuAction285(row(),{
   scope,revision:4,ticket:own,rows:new Map([['m1',row()]])
  },scope,4,own,bad),null);
 }
});
test('v285 server id reused for another author or sent time is rejected',()=>{
 assert.equal(active(row(),[row('m1',{sender_id:'different'})]),null);
 assert.equal(active(row(),[row('m1',{sent_at:'2026-11-23T13:00:00Z'})]),null);
});
test('v285 optimistic unsent group bubbles do not authorize menu actions',()=>{
 const local=row('local-1'),t={...ticket(),messageId:'local-1'};
 assert.equal(active(local,[local],t,t),null);
});
test('v285 no selected message, ticket or committed owner cannot authorize action',()=>{
 const own=ticket();
 assert.equal(currentGroupMenuAction285(null,{
  scope,revision:4,ticket:own,rows:new Map([['m1',row()]])
 },scope,4,own,true),null);
 assert.equal(currentGroupMenuAction285(row(),null,scope,4,own,true),null);
 assert.equal(currentGroupMenuAction285(row(),{
  scope,revision:4,ticket:own,rows:new Map([['m1',row()]])
 },scope,4,null,true),null);
});
test('v285 missing/empty scope denies access even to otherwise matching rows',()=>{
 const old={scope:'',revision:4,messageId:'m1'};
 assert.equal(currentGroupMenuAction285(row(),{
  scope:'',revision:4,ticket:old,rows:new Map([['m1',row()]])
 },'',4,old,true),null);
});
test('v285 helper is pure and has no network, clipboard, persistence or UI mutations',()=>{
 for(const banned of ['fetch(', 'api(', 'AsyncStorage','SecureStore','Clipboard.',
  'onForwardText(', 'setActionMessage(', 'console.', 'setTimeout('])
  assert.ok(!helper.includes(banned),banned);
});
test('v285 group tracks one longpress ticket with the committed history and revision',()=>{
 assert.ok(screen.includes('const [menuTicket285,setMenuTicket285]=useState<GroupMenuTicket285|null>(null);'));
 assert.ok(screen.includes('const committedMenu285=useRef<CommittedGroupMenu285<ChatMessage>>({'));
 assert.ok(screen.includes('setMenuTicket285({'));
 assert.ok(screen.includes('scope:mutationScope207,revision:menuRevision218,messageId:item.id,'));
 assert.ok(screen.includes('const active=isForeground&&!membersOpen&&'));
 assert.ok(screen.includes('actionMessageSnapshot281?.id===menuTicket285?.messageId&&'));
 assert.ok(screen.includes('currentGroupSend202(menuRevision218,mutationOwner207.current);'));
 assert.ok(screen.includes('return()=>{committedMenu285.current={'));
});
test('v285 checks canonical server row and current menu before every action',()=>{
 const start=screen.indexOf('function resolveGroupMenuAction285(');
 const end=screen.indexOf('  // Preserve the private unsent draft;',start);
 const code=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(code.includes('currentGroupMenuAction285('));
 assert.ok(code.includes('committedMenu285.current,mutationScope207,'));
 assert.ok(code.includes('menuRevision218,menuTicket285,isForeground'));
 assert.ok(screen.includes('const canonical285=resolveGroupMenuAction285(message);'));
 assert.ok((screen.match(/const canonical285=resolveGroupMenuAction285\(message\);/g)||[]).length===3);
});
test('v285 Copy and Forward use canonical current message text',()=>{
 const begin=screen.indexOf('async function copyGroupMessage(');
 const end=screen.indexOf('function beginGroupEdit(',begin);
 const code=screen.slice(begin,end);
 assert.ok(code.includes('Clipboard.setStringAsync(canonical285.content,'));
 assert.ok(code.includes('onForwardText(canonical285.content);'));
 assert.ok(!code.includes('Clipboard.setStringAsync(message.content,'));
 assert.ok(!code.includes('onForwardText(message.content);'));
 assert.ok(screen.includes('onPress={()=>forwardGroupMessage285(actionMessage)'));
});
test('v285 group Save uses only the current loaded ID and cannot close new menu',()=>{
 const begin=screen.indexOf('async function saveGroupText(');
 const end=screen.indexOf('  // Preserve the private unsent draft;',begin);
 const code=screen.slice(begin,end);
 assert.ok(code.includes('groupSaveLocked215('));
 assert.ok(code.includes("message_id:canonical285.id"));
 assert.ok(code.includes('committedMenu285.current.ticket!==ticket285'));
 assert.ok(code.includes('committedMenu285.current.ticket===ticket285'));
 assert.ok(code.includes('groupSaveLock215.current=releaseGroupSave215('));
});
test('v285 old Copy Promise cannot dismiss a newly opened group menu',()=>{
 const begin=screen.indexOf('async function copyGroupMessage(');
 const end=screen.indexOf('function forwardGroupMessage285(',begin);
 const code=screen.slice(begin,end);
 assert.ok(code.includes('const ticket285=menuTicket285;'));
 assert.ok(code.includes('currentGroupSend202(revision208,mutationOwner207.current)&&'));
 assert.ok(code.includes('committedMenu285.current.ticket===ticket285'));
 assert.ok(code.includes('setActionMessage(current=>current?.id===message.id?null:current);'));
});
test('v285 keep old emoji Reply moderation and accessibility controls',()=>{
 for(const token of [
  'onPress={()=>void copyGroupMessage(actionMessage)',
  'onPress={()=>void saveGroupText(actionMessage)',
  'onPress={()=>forwardGroupMessage285(actionMessage)',
  'accessibilityLabel="Copy group message"',
  'accessibilityLabel="Forward group message"',
  'accessibilityLabel="Save group message"',
  'onPress={()=>confirmGroupDelete(actionMessage)',
  'onPress={()=>beginGroupEdit(actionMessage)',
  'reactToMessage(actionMessage.id, emoji)',
 ])assert.ok(screen.includes(token),token);
});
test('v285 helper and existing group TSX parse without syntax errors',()=>{
 for(const [path,code,kind] of [
  ['currentGroupMenuAction285.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
