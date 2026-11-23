import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentGroupReply286} from '../currentGroupReply286.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../currentGroupReply286.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const scope='event|account|jwt|foreground';
const row=(id='m1',extra={})=>({
 id,sender_id:'account',sent_at:'2026-11-23T12:00:00Z',
 content:'old',deleted_at:null,...extra,
});
function actual(message=row(),history=[row()],currentScope=scope,
  committedScope=currentScope,revision=3,committedRevision=revision,
  foreground=true,writable=true){
 return currentGroupReply286(message,{scope:committedScope,revision:committedRevision,
  rows:new Map(history.map(x=>[x.id,x]))},currentScope,revision,foreground,writable);
}

test('v286 the visible server message can become a Reply target',()=>{
 const selected=row(),canonical=row();
 assert.strictEqual(actual(selected,[canonical]),canonical);
});
test('v286 edited original is used for a new Reply preview',()=>{
 const stale=row(),edited=row('m1',{content:'new body'});
 assert.strictEqual(actual(stale,[edited]),edited);
});
test('v286 server-deleted original cannot be selected by a stale swipe',()=>{
 assert.equal(actual(row(),[row('m1',{deleted_at:'2026-11-23T12:05:00Z'})]),null);
});
test('v286 evicted original cannot be selected by old swipe or failed-draft recovery',()=>{
 assert.equal(actual(row(),[]),null);
 assert.equal(actual(row(),[row('m2')]),null);
});
test('v286 A to B to A fails closed by mutation revision',()=>{
 assert.equal(actual(row(),[row()],scope,scope,5,3),null);
});
test('v286 another account/token/activity cannot borrow old Reply snapshot',()=>{
 for(const newScope of ['other|account|jwt|foreground',
   'event|other|jwt|foreground','event|account|fresh|foreground']){
  assert.equal(actual(row(),[row()],newScope,scope),null);
 }
});
test('v286 background and malformed foreground never allow Reply',()=>{
 for(const state of [false,0,1,'true',null,undefined,[],{}])
  assert.equal(currentGroupReply286(row(),{scope,revision:3,rows:new Map([['m1',row()]])},
    scope,3,state,true),null);
});
test('v286 closed/read-only chat forbids new Reply',()=>{
 for(const state of [false,0,1,'true',null,undefined,{},[]])
  assert.equal(currentGroupReply286(row(),{scope,revision:3,rows:new Map([['m1',row()]])},
    scope,3,true,state),null);
});
test('v286 invalid revision values cannot authorize Reply',()=>{
 for(const rev of [-1,1.5,NaN,Infinity,null,undefined,'3']){
  assert.equal(currentGroupReply286(row(),{scope,revision:rev,
    rows:new Map([['m1',row()]])},scope,rev,true,true),null);
 }
});
test('v286 different committed revision fails closed',()=>{
 assert.equal(actual(row(),[row()],scope,scope,3,4),null);
});
test('v286 other sender or sent time under reused ID fails closed',()=>{
 assert.equal(actual(row(),[row('m1',{sender_id:'other'})]),null);
 assert.equal(actual(row(),[row('m1',{sent_at:'2026-11-23T15:00:00Z'})]),null);
});
test('v286 provisional local rows cannot become Reply originals',()=>{
 assert.equal(actual(row('local-1'),[row('local-1')]),null);
});
test('v286 nil or malformed selection returns no Reply',()=>{
 for(const invalid of [null,undefined,{},[],false,42,'m1'])
  assert.equal(currentGroupReply286(invalid,{scope,revision:3,
    rows:new Map([['m1',row()]])},scope,3,true,true),null);
});
test('v286 missing committed history returns no Reply',()=>{
 assert.equal(currentGroupReply286(row(),null,scope,3,true,true),null);
 assert.equal(currentGroupReply286(row(),undefined,scope,3,true,true),null);
});
test('v286 empty or missing rendered scope refuses Reply',()=>{
 assert.equal(currentGroupReply286(row(),{scope:'',revision:3,
   rows:new Map([['m1',row()]])},'',3,true,true),null);
 assert.equal(currentGroupReply286(row(),{scope,revision:3,
   rows:new Map([['m1',row()]])},undefined,3,true,true),null);
});
test('v286 cancelled Reply remains possible without a loaded original',()=>{
 const match=group.match(/const original286=next===null\?null:currentGroupReply286\(/);
 assert.ok(match);
 assert.ok(group.includes('if(next!==null&&!original286)return;'));
 assert.ok(group.includes('setReplySelection217({revision:replyRevision217,message:original286});'));
});
test('v286 original comes only from layout-committed foreground group history',()=>{
 assert.ok(group.includes('const committedReply286=useRef<GroupReplyOwner286<ChatMessage>>({'));
 assert.ok(group.includes('rows:isForeground'));
 assert.ok(group.includes('new Map<string,ChatMessage>(messages.map(row=>[row.id,row]))'));
 assert.ok(group.includes("scope:'',revision:-1,rows:new Map<string,ChatMessage>()"));
 assert.ok(group.includes('},[mutationScope207,replyMutationRevision217,isForeground,messages]);'));
});
test('v286 Reply and Edit menu actions resolve same current longpress opening',()=>{
 const grpEdit=group.slice(group.indexOf('function beginGroupEdit('),
   group.indexOf('  const canDeleteOwnText=',group.indexOf('function beginGroupEdit(')));
 const grpMenu=group.slice(group.indexOf('accessibilityLabel="Reply to selected message"')-600,
   group.indexOf('accessibilityLabel="Reply to selected message"')+300);
 assert.ok(grpEdit.includes('const original286=resolveGroupMenuAction285(message);'));
 assert.ok(grpEdit.includes('canEditOwnText(original286)'));
 assert.ok(grpEdit.includes('setEditingMessage(original286);'));
 assert.ok(grpEdit.includes('setEditingText(original286.content);'));
 assert.ok(group.includes('const original286=resolveGroupMenuAction285(actionMessage);'));
 assert.ok(group.includes('setReplyTo(original286);setActionMessage(null);'));
 assert.ok(grpMenu.includes('setReplyTo(original286);setActionMessage(null);'));
});
test('v286 Direct swipe resolves last committed row while menu Reply resolves menu owner',()=>{
 const a=direct.indexOf('function beginDirectReply(');
 const b=direct.indexOf('function beginDirectEdit(',a);
 const code=direct.slice(a,b);
 assert.ok(code.includes('fromContextMenu'));
 assert.ok(code.includes('?resolveDirectMenuAction284(message)'));
 assert.ok(code.includes(':currentDirectReaction282(message,committedReaction282.current.rows,'));
 assert.ok(code.includes('setReplyTo(original286);'));
 assert.ok(code.includes('messageId:original286.id'));
});
test('v286 Direct Edit refuses old menu and uses latest canonical text',()=>{
 const a=direct.indexOf('function beginDirectEdit(');
 const b=direct.indexOf('function deleteOwnMessage(',a);
 const code=direct.slice(a,b);
 assert.ok(code.includes('const original286=resolveDirectMenuAction284(message);'));
 assert.ok(code.includes('original286.sender_id!==userId||latestMutating283.current'));
 assert.ok(code.includes('setEditingMessage(original286);setEditingText(original286.content);'));
 assert.ok(code.includes('messageId:original286.id'));
});
test('v286 cancelled Reply and failed draft recovery retain their own safety checks',()=>{
 assert.ok(group.includes('setReplyTo(currentTarget238);'));
 assert.ok(group.includes('onPress={() => setReplyTo(null)}'));
 assert.ok(direct.includes('onPress={()=>setReplyTo(null)}'));
 assert.ok(direct.includes('if(currentOriginal272)setReplyTo(currentOriginal272);'));
 assert.ok(group.includes('canRestoreFailedDraft272('));
 assert.ok(direct.includes('canRestoreFailedDraft272('));
});
test('v286 group Reply keeps writable, foreground and epoch guards at press time',()=>{
 assert.ok(group.includes('replyMutationRevision217,isForeground,chat.status===\'ACTIVE\''));
 assert.ok(group.includes('if(next!==null&&!original286)return;'));
 assert.ok(group.includes("if(!original286||mutationStatus216.current!=='ACTIVE'||"));
 assert.ok(group.includes('currentGroupSend202(menuRevision218,mutationOwner207.current)'));
});
test('v286 pure Reply guard has no networking, storage, focus, draft or mutation effects',()=>{
 for(const forbidden of ['fetch(', 'api(', 'Clipboard.', 'AsyncStorage','SecureStore',
  'setReplyTo(', 'setEditingMessage(', 'setDraft(', 'Keyboard.dismiss(', 'onSend('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v286 helper and chat UI parse cleanly as TypeScript/TSX',()=>{
 for(const [name,body,kind] of [
  ['currentGroupReply286.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const f=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(f.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
