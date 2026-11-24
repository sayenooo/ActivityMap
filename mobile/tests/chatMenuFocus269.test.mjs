import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatMenuFocusTarget269} from '../chatMenuFocus269.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatMenuFocus269.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const ticket=(kind='reply')=>({kind,scope:'event|user|session',revision:4,messageId:'message-1'});
const defaults=[ticket(),'event|user|session',4,true,null,'message-1',true];
const check=(...args)=>{
 const values=defaults.map((value,i)=>i<args.length?args[i]:value);
 return chatMenuFocusTarget269(...values);
};

test('v269 selected group Reply may focus only its own message',()=>{
 assert.equal(check(),'reply');
 assert.equal(check(ticket('reply'),'event|user|session',4,true,null,'different'),null);
});
test('v269 selected Edit focuses the editing composer only',()=>{
 assert.equal(check(ticket('edit'),'event|user|session',4,true,'message-1',null,true),'edit');
 assert.equal(check(ticket('edit'),'event|user|session',4,true,null,'message-1',true),null);
});
test('v269 dismissing a menu without selecting action never forces keyboard',()=>{
 assert.equal(check(null),null);
 assert.equal(check(undefined),null);
});
test('v269 another account/peer/group can never take the keyboard',()=>{
 assert.equal(check(ticket(),'different|user|session'),null);
 assert.equal(check(ticket(),''),null);
 assert.equal(check(ticket(),'event|other|session'),null);
});
test('v269 A -> B -> A with same IDs cannot replay old revision',()=>{
 assert.equal(check(ticket(),'event|user|session',5),null);
 assert.equal(check(ticket(),'event|user|session',3),null);
});
test('v269 backgrounded or read-only composer never gains focus',()=>{
 assert.equal(check(ticket(),'event|user|session',4,false),null);
 assert.equal(check(ticket(),'event|user|session',4,true,null,'message-1',false),null);
});
test('v269 a deleted/missing/switched Reply selected id fails closed',()=>{
 for(const target of [null,undefined,'','message-2','local-123'])
  assert.equal(check(ticket(),'event|user|session',4,true,null,target),null);
});
test('v269 Edit cannot focus Reply and Reply cannot focus Edit',()=>{
 assert.equal(check(ticket('edit'),'event|user|session',4,true,null,'message-1'),null);
 assert.equal(check(ticket('reply'),'event|user|session',4,true,'message-1',null),null);
});
test('v269 malformed request and fake action do not grant focus',()=>{
 for(const kind of [null,1,'both','delete',{},undefined]){
  assert.equal(check({...ticket(),kind}),null);
 }
 assert.equal(check({...ticket(),messageId:'local-1'}),null);
 assert.equal(check({...ticket(),messageId:''}),null);
});
test('v269 malformed revision cannot authorize focus',()=>{
 for(const revision of [-1,1.2,Infinity,NaN,'4',null])
  assert.equal(check(ticket(),'event|user|session',revision),null);
});
test('v269 pure helper never edits messages, drafts or network',()=>{
 assert.deepEqual(ticket(),{kind:'reply',scope:'event|user|session',revision:4,messageId:'message-1'});
 for(const term of ['fetch(', 'api(', 'setDraft(', 'onSend(', 'SecureStore',
  'AsyncStorage', 'Keyboard.dismiss(', 'setTimeout('])
  assert.ok(!helper.includes(term),term);
});
test('v269 group Reply menu must capture exact scope and current epoch',()=>{
 assert.ok(group.includes("kind:'reply',scope:photoScope124,revision:menuRevision218,"));
 assert.ok(group.includes('messageId:original286.id,'));
 assert.ok(group.includes('currentGroupSend202(menuRevision218,mutationOwner207.current)'));
 assert.ok(group.includes('messageScope180!==photoScope124'));
});
test('v269 group Edit menu captures explicit intent after permissions',()=>{
 const from=group.indexOf('  function beginGroupEdit(');
 const until=group.indexOf('  const canDeleteOwnText=',from);
 const code=group.slice(from,until);
 assert.ok(code.includes('canEditOwnText(original286)'));
 assert.ok(code.includes('menuFocus269.current={'));
 assert.ok(code.includes("kind:'edit',scope:photoScope124,revision:menuRevision218,"));
 assert.ok(code.includes('messageId:original286.id,'));
 assert.ok(code.includes('setEditingMessage(original286)'));
});
test('v269 group onDismiss consumes request and focuses only verified target',()=>{
 const from=group.indexOf('accessibilityLabel="Group message context menu"');
 const until=group.indexOf('      {!!actionMessage&&messageScope180===photoScope124',from);
 const code=group.slice(from,until);
 assert.ok(code.includes('const pending=menuFocus269.current;'));
 assert.ok(code.includes('menuFocus269.current=null;'));
 assert.ok(code.includes('chatMenuFocusTarget269(pending,photoScope124,'));
 assert.ok(code.includes("if(target==='edit')editComposerRef181.current?.focus();"));
 assert.ok(code.includes("else if(target==='reply')replyComposerRef183.current?.focus();"));
 assert.ok(!code.includes('if(editingMessage)editComposerRef181.current?.focus()'));
});
test('v269 DM only schedules post-modal focus for actual menu Reply',()=>{
 const from=direct.indexOf('  function beginDirectReply(');
 const until=direct.indexOf('  function beginDirectEdit(',from);
 const code=direct.slice(from,until);
 assert.ok(code.includes('if(fromContextMenu)menuFocus269.current={'));
 assert.ok(code.includes("kind:'reply',scope:directScope156,revision:0,messageId:original286.id"));
 assert.ok(code.includes('else menuFocus269.current=null;'));
 assert.ok(code.includes('if(!fromContextMenu)replyComposerRef183.current?.focus();'));
 assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
});
test('v269 DM Edit focus request is scoped and requires edit permission',()=>{
 const from=direct.indexOf('  function beginDirectEdit(');
 const until=direct.indexOf('  function deleteOwnMessage(',from);
 const code=direct.slice(from,until);
 assert.ok(code.includes('original286.sender_id!==userId||latestMutating283.current'));
 assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(code.includes("kind:'edit',scope:directScope156,revision:0,messageId:original286.id"));
});
test('v269 DM onDismiss rejects stale scope and consumes focus ticket',()=>{
 const from=direct.indexOf('accessibilityLabel="Private message context menu"');
 const until=direct.indexOf('      {!!selectedMessage&&!selectedMessage.deleted_at',from);
 const code=direct.slice(from,until);
 assert.ok(code.includes('const pending=menuFocus269.current;'));
 assert.ok(code.includes('menuFocus269.current=null;'));
 assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(code.includes('chatMenuFocusTarget269(pending,directScope156,0,'));
 assert.ok(!code.includes('if(editingMessage)editComposerRef181.current?.focus()'));
});
test('v269 account/session switches discard pending modal focus',()=>{
 assert.ok(group.includes('menuFocus269.current=null;\n  },[activityId,userId,authToken]);'));
 assert.ok(direct.includes('menuFocus269.current=null;\n  },[peer.user_id,userId,token]);'));
});
test('v269 edit cancel restoration and unchanged send paths remain',()=>{
 assert.ok(group.includes('cancelEditFocus268.current='));
 assert.ok(direct.includes('cancelEditFocus268.current='));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(group.includes('setReplyTo(item); setActionMessage(null);'));
});
test('v269 opening a fresh group menu discards any old focus request',()=>{
 const start=group.indexOf('onLongPress={event => {',group.indexOf('renderItem='));
 const end=group.indexOf('onTouchStart={event => {',start);
 const press=group.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.ok(press.includes('currentGroupSend202(menuRevision218,mutationOwner207.current)'));
 assert.ok(press.includes('menuFocus269.current=null;'));
 assert.ok(press.indexOf('menuFocus269.current=null;')<press.indexOf('setActionMessage(item);'));
});
test('v269 a stale DM long-press cannot open new menu or inherit old focus',()=>{
 const start=direct.indexOf('onLongPress={event=>{');
 const end=direct.indexOf('style={[styles.bubble,',start);
 const press=direct.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.ok(press.includes('latestDirectScope167.current===directScope156'));
 assert.ok(press.includes('menuFocus269.current=null;'));
 assert.ok(press.indexOf('menuFocus269.current=null;')<press.indexOf('setSelectedMessage(message);'));
});
test('v269 source and both screens parse as TS/TSX',()=>{
 for(const [path,source,kind] of [
  ['chatMenuFocus269.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
