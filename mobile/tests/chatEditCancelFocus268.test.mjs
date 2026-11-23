import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {shouldRestoreCancelEditFocus268} from '../chatEditCancelFocus268.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatEditCancelFocus268.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const ticket={scope:'event|user|session',revision:7,wasFocused:true};
const defaults=[ticket,ticket.scope,7,true,true,false,false];
const check=(...args)=>{
 const values=defaults.map((value,i)=>i<args.length?args[i]:value);
 return shouldRestoreCancelEditFocus268(...values);
};
function cancelAction(source,label){
 const start=source.indexOf('accessibilityLabel="'+label+'"');
 const end=source.indexOf('</Pressable>',start);
 assert.ok(start>=0&&end>start);
 return source.slice(start,end);
}

test('v268 restores composer focus after a focused explicit Cancel Edit',()=>{
 assert.equal(check(),true);
});
test('v268 does not pop up keyboard if editor was not focused',()=>{
 assert.equal(check({...ticket,wasFocused:false}),false);
});
test('v268 rejects ambiguous and malformed focused states',()=>{
 for(const focus of [undefined,null,'true',1,{},[]])
  assert.equal(check({...ticket,wasFocused:focus}),false);
});
test('v268 a different event or DM scope cannot inherit focus',()=>{
 assert.equal(check(ticket,'other-group|user|session'),false);
 assert.equal(check(ticket,''),false);
 assert.equal(check(ticket,undefined),false);
});
test('v268 same-scope group A→B→A cannot restore old epoch focus',()=>{
 assert.equal(check(ticket,ticket.scope,8),false);
 assert.equal(check(ticket,ticket.scope,6),false);
});
test('v268 malformed or unsafe revisions are never accepted',()=>{
 for(const n of [-1,1.5,NaN,Infinity,-Infinity,'7',null,undefined])
  assert.equal(check(ticket,ticket.scope,n),false);
});
test('v268 background and not-ready drafts do not force keyboard focus',()=>{
 assert.equal(check(ticket,ticket.scope,7,false),false);
 assert.equal(check(ticket,ticket.scope,7,true,false),false);
 assert.equal(check(ticket,ticket.scope,7,true,true,true),false);
});
test('v268 editing in progress or no request does not restore focus',()=>{
 assert.equal(check(ticket,ticket.scope,7,true,true,false,true),false);
 assert.equal(check(null),false);
 assert.equal(check(undefined),false);
});
test('v268 the pure focus resolver has no message/network/storage effects',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage',
   'setDraft(', 'onSend(', 'Keyboard.dismiss(', '.focus(', 'setTimeout('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v268 group Cancel Edit captures active TextInput state before clearing edit',()=>{
 const action=cancelAction(group,'Cancel group message edit');
 assert.ok(action.includes('editComposerRef181.current?.isFocused()===true'));
 assert.ok(action.includes('cancelEditFocus268.current={'));
 assert.ok(action.includes('scope:photoScope124,revision:replyRevision217'));
 assert.ok(action.includes("setEditingMessage(null);setEditingText('');"));
 assert.ok(action.indexOf('cancelEditFocus268.current=')<
   action.indexOf('setEditingMessage(null);'));
});
test('v268 private Cancel Edit captures current user+peer session and focus',()=>{
 const action=cancelAction(direct,'Cancel private message edit');
 assert.ok(action.includes('editComposerRef181.current?.isFocused()===true'));
 assert.ok(action.includes('scope:directScope156,revision:0'));
 assert.ok(action.includes("setEditingMessage(null);setEditingText('');"));
});
test('v268 stale group and direct cancel callbacks are inert',()=>{
 const g=cancelAction(group,'Cancel group message edit');
 const d=cancelAction(direct,'Cancel private message edit');
 assert.ok(g.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(g.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(d.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(g.includes('if(!isForeground||'));
 assert.ok(d.includes('if(!isForeground||'));
});
test('v268 group effect restores focus only after editor unmount and clears ticket',()=>{
 const start=group.indexOf('const cancelEditFocus268=useRef<');
 const end=group.indexOf('  const canEditOwnText=',start);
 const part=group.slice(start,end);
 assert.ok(part.includes('if(editingMessage)return;'));
 assert.ok(part.includes('cancelEditFocus268.current=null;'));
 assert.ok(part.includes('shouldRestoreCancelEditFocus268('));
 assert.ok(part.includes('replyComposerRef183.current?.focus();'));
 assert.ok(part.includes("chat.status==='ACTIVE'"));
 assert.ok(part.includes('ticket,photoScope124,replyRevision217,isForeground,draftReady250'));
});
test('v268 private effect restores focus only into verified ready private draft',()=>{
 const start=direct.indexOf('  const directScope156=');
 const end=direct.indexOf('  useEffect(()=>{draftEditEpoch251.current+=1;',start);
 const part=direct.slice(start,end);
 assert.ok(start>=0&&end>start);
 assert.ok(part.includes('if(editingMessage)return;'));
 assert.ok(part.includes('cancelEditFocus268.current=null;'));
 assert.ok(part.includes('shouldRestoreCancelEditFocus268('));
 assert.ok(part.includes('ticket,directScope156,0,isForeground,draftReady70'));
 assert.ok(part.includes('!!draftLoadError70,false'));
 assert.ok(part.includes('replyComposerRef183.current?.focus();'));
});
test('v268 session resets clear pending focus and existing composer text is preserved',()=>{
 assert.ok(group.includes("cancelEditFocus268.current=null;\n    editIntentRevision270.current+=1;\n    menuFocus269.current=null;"));
 assert.ok(direct.includes("cancelEditFocus268.current=null;\n    editIntentRevision270.current+=1;\n    menuFocus269.current=null;"));
 assert.ok(group.includes('value={composerValue243}'));
 assert.ok(direct.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
});
test('v268 saving, replying, sending still use existing independent handlers',()=>{
 assert.ok(group.includes('onPress={()=>void saveGroupEdit()}'));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void editOwnMessage()}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(group.includes('onPress={() => setReplyTo(null)}'));
 assert.ok(direct.includes('onPress={()=>setReplyTo(null)}'));
});
test('v268 helper and both chat panels parse as TS/TSX',()=>{
 for(const [filename,code,kind] of [
  ['chatEditCancelFocus268.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
