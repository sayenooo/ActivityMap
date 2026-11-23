import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canActOnFailedRow274,canActOnFailedNotice274} from '../chatFailedActionScope274.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../chatFailedActionScope274.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const scope='user|peer|session';
const row={id:'local-direct-12',content:'unsent private text',delivery:'failed'};
const ticket={scope,id:row.id,content:row.content};
const defaults=[ticket,scope,scope,[row]];
const allowed=(...args)=>{
  // Preserve explicit undefined/null: default JS parameters would hide them.
  const values=defaults.map((value,i)=>i<args.length?args[i]:value);
  return canActOnFailedRow274(...values);
};
const segment=(source,a,b)=>{
  const start=source.indexOf(a),end=source.indexOf(b,start+a.length);
  assert.ok(start>=0&&end>start,'Cannot find segment '+a);
  return source.slice(start,end);
};
const privateFailed=segment(direct,
 "pending.delivery==='failed'&&<View style={styles.failedBubbleActions131}>",
 '        </React.Fragment>');
const privateNotice=segment(direct,
 'accessibilityLabel="Copy earlier unsent private message"',
 '    {loading&&messages.length===0');
const groupFailed=segment(group,
 "{'delivery' in item && item.delivery === 'failed' && <Pressable",
 '{reactionBusyId128===item.id');

test('v274 current committed failed message authorizes deliberate Copy or Dismiss',()=>{
 assert.equal(allowed(),true);
 assert.equal(allowed({...ticket,id:'local-44'},scope,scope,
   [{...row,id:'local-44'}]),true);
});
test('v274 switching to B disables old A callback even if row A remains in closure',()=>{
 assert.equal(allowed(ticket,'user|friendB|session'),false);
 assert.equal(allowed(ticket,scope,'user|friendB|session'),false);
});
test('v274 A→B→A does not resurrect old failed-row actions after outbox clears',()=>{
 assert.equal(allowed(ticket,scope,scope,[]),false);
 assert.equal(allowed(ticket,scope,scope,[{...row,id:'local-direct-13'}]),false);
});
test('v274 the optimistic ID must still be a live failed message',()=>{
 assert.equal(allowed(ticket,scope,scope,[{...row,delivery:'sent'}]),false);
 assert.equal(allowed(ticket,scope,scope,[{...row,delivery:'sending'}]),false);
 assert.equal(allowed(ticket,scope,scope,[{...row,delivery:'deleted'}]),false);
});
test('v274 matching ID with changed content cannot copy an old snapshot',()=>{
 assert.equal(allowed(ticket,scope,scope,[{...row,content:'different text'}]),false);
});
test('v274 wrong account or token invalidates stale text access',()=>{
 assert.equal(allowed(ticket,'someoneElse|peer|session'),false);
 assert.equal(allowed(ticket,'user|peer|newToken'),false);
});
test('v274 malformed or non-local IDs cannot authorize a network-status action',()=>{
 for(const id of ['', 'server-id', 'local', undefined, null, 42])
  assert.equal(allowed({...ticket,id}),false);
});
test('v274 malformed scope, content, ticket or rows fail closed',()=>{
 assert.equal(allowed(null),false);
 assert.equal(allowed(undefined),false);
 assert.equal(allowed({...ticket,scope:''}),false);
 assert.equal(allowed({...ticket,content:''}),false);
 assert.equal(allowed({...ticket,content:null}),false);
 for(const rows of [null,undefined,{},'not rows'])
  assert.equal(allowed(ticket,scope,scope,rows),false);
});
test('v274 ignored rows do not mutate or disappear from the helper',()=>{
 const rows=[row];
 assert.equal(allowed(ticket,scope,scope,rows),true);
 assert.equal(rows.length,1);
 assert.deepEqual(rows[0],row);
});
test('v274 earlier failed private notice is available only in exact committed scope',()=>{
 assert.equal(canActOnFailedNotice274(scope,scope,scope,'old text','old text'),true);
 assert.equal(canActOnFailedNotice274(scope,'other',scope,'old text','old text'),false);
 assert.equal(canActOnFailedNotice274(scope,scope,'other','old text','old text'),false);
});
test('v274 replaced or dismissed notice cannot be copied by stale callback',()=>{
 assert.equal(canActOnFailedNotice274(scope,scope,scope,'old text','new text'),false);
 assert.equal(canActOnFailedNotice274(scope,scope,scope,'old text',null),false);
});
test('v274 malformed notice and empty text fail closed',()=>{
 for(const value of [null,undefined,'',[],{}])
  assert.equal(canActOnFailedNotice274(scope,scope,scope,value,value),false);
 assert.equal(canActOnFailedNotice274(null,scope,scope,'text','text'),false);
 assert.equal(canActOnFailedNotice274('',scope,scope,'text','text'),false);
});
test('v274 group failed Copy and Restore use current session plus row membership',()=>{
 assert.ok(groupFailed.includes('!currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(groupFailed.includes('!currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(groupFailed.includes('!canActOnFailedRow274({'));
 assert.ok(groupFailed.includes('sendOwner202.current.scope,photoScope124,scopedOutbox202'));
 assert.ok(groupFailed.indexOf('!canActOnFailedRow274(')<
   groupFailed.indexOf('if(validRecovery272)'));
 assert.ok(groupFailed.includes('Clipboard.setStringAsync(item.content'));
});
test('v274 private committed outbox is read from layout effects, not discarded renders',()=>{
 assert.ok(direct.includes('const committedFailedOutbox274=useRef({'));
 assert.ok(direct.includes('React.useLayoutEffect(()=>{\n    committedFailedOutbox274.current={'));
 assert.ok(direct.includes("committedFailedOutbox274.current={scope:'',rows:[],notice:null};"));
 assert.ok(direct.includes('},[directScope156,scopedPending275,scopedFailedNotice275]);'));
});
test('v274 private Restore also rejects a no-longer-committed failed row',()=>{
 assert.ok(privateFailed.includes('!canActOnFailedRow274({'));
 assert.ok(privateFailed.includes('scope:directScope156,id:pending.id,content:pending.content'));
 assert.ok(privateFailed.includes('committedFailedOutbox274.current.rows))return;'));
 assert.ok(privateFailed.indexOf('!canActOnFailedRow274({')<
   privateFailed.indexOf('changePrivateDraft130(pending.content)'));
});
test('v274 private failed-row Copy and Dismiss verify scope and exact failed row',()=>{
 const cp=segment(privateFailed,'accessibilityLabel="Copy failed private message"',
   'accessibilityLabel="Dismiss failed private message"');
 const dismiss=privateFailed.slice(privateFailed.indexOf('accessibilityLabel="Dismiss failed private message"'));
 for(const block of [cp,dismiss]){
  assert.ok(block.includes('!isForeground||!canActOnFailedRow274({'));
  assert.ok(block.includes('latestDirectScope167.current'));
  assert.ok(block.includes('committedFailedOutbox274.current.rows))return;'));
 }
 assert.ok(cp.indexOf('canActOnFailedRow274(')<cp.indexOf('Clipboard.setStringAsync(pending.content)'));
 assert.ok(dismiss.indexOf('canActOnFailedRow274(')<
   dismiss.indexOf('setPendingDirect131(rows=>rows.filter(row=>row.id!==pending.id))'));
});
test('v274 earlier failed-message banner Copy and Dismiss validate committed notice',()=>{
 const copy=segment(privateNotice,'accessibilityLabel="Copy earlier unsent private message"',
   'accessibilityLabel="Dismiss earlier unsent private message"');
 const dismiss=privateNotice.slice(privateNotice.indexOf('accessibilityLabel="Dismiss earlier unsent private message"'));
 for(const block of [copy,dismiss]){
   assert.ok(block.includes('!isForeground||!canActOnFailedNotice274('));
   assert.ok(block.includes('committedFailedOutbox274.current.notice))return;'));
 }
 assert.ok(copy.indexOf('canActOnFailedNotice274(')<
  copy.indexOf('Clipboard.setStringAsync(failedPending130)'));
 assert.ok(dismiss.indexOf('canActOnFailedNotice274(')<
  dismiss.indexOf('setFailedPending130(null)'));
});
test('v274 no automatic retry, draft rewrite or modal keyboard side effect',()=>{
 for(const bad of ['fetch(', 'api(', 'onSend(', 'setDraft(', 'setReplyTo(',
   'SecureStore','AsyncStorage','Clipboard.', 'Keyboard.dismiss(','.focus('])
   assert.ok(!helper.includes(bad),bad);
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
});
// Exercise the actual JSX onPress bodies with controlled committed data.
// This detects unscoped Copy/Dismiss regressions, not only helper regressions.
function actualFailedPress274(label,state){
 const start=direct.indexOf('accessibilityLabel="'+label+'"');
 const press=direct.indexOf('onPress={()=>{',start);
 const end=direct.indexOf('}}',press+'onPress={()=>{'.length);
 assert.ok(start>=0&&press>start&&end>press,'No action for '+label);
 const body=direct.slice(press+'onPress={()=>{'.length,end);
 const keys=['isForeground','pending','directScope156','latestDirectScope167',
   'committedFailedOutbox274','canActOnFailedRow274','canActOnFailedNotice274',
   'Clipboard','setPendingDirect131','failedPending130','setFailedPending130'];
 const callback=Function(...keys,'return ()=>{'+body+'};')(
   ...keys.map(key=>state[key]));
 callback();
}
function createFailedActions274(activeScope='user|peer|session',
 rows=[{id:'local-direct-12',content:'unsent private text',delivery:'failed'}],
 notice='earlier text',foreground=true){
 const state={
  directScope156:'user|peer|session',isForeground:foreground,
  pending:{id:'local-direct-12',content:'unsent private text',delivery:'failed'},
  latestDirectScope167:{current:activeScope},
  committedFailedOutbox274:{current:{scope:activeScope,rows,notice}},
  failedPending130:'earlier text',
  canActOnFailedRow274,canActOnFailedNotice274,
  copied:[],removed:0,noticeDismissed:0,
 };
 state.Clipboard={setStringAsync:value=>{
  state.copied.push(value);
  return Promise.resolve();
 }};
 state.setPendingDirect131=updater=>{
  state.removed+=1;
  state.committedFailedOutbox274.current.rows=
   updater(state.committedFailedOutbox274.current.rows);
 };
 state.setFailedPending130=value=>{
  state.noticeDismissed+=1;
  state.committedFailedOutbox274.current.notice=value;
 };
 return state;
}
test('v274 actual pending Copy and Dismiss work only for committed matching row',()=>{
 const current=createFailedActions274();
 actualFailedPress274('Copy failed private message',current);
 assert.deepEqual(current.copied,['unsent private text']);
 actualFailedPress274('Dismiss failed private message',current);
 assert.equal(current.removed,1);
 assert.equal(current.committedFailedOutbox274.current.rows.length,0);
 // The row is now gone; a delayed Copy cannot recover the old content.
 actualFailedPress274('Copy failed private message',current);
 assert.equal(current.copied.length,1);
});
test('v274 actual pending Copy and Dismiss cannot act on switched peer or A-B-A',()=>{
 const switched=createFailedActions274('user|other|session');
 actualFailedPress274('Copy failed private message',switched);
 actualFailedPress274('Dismiss failed private message',switched);
 assert.deepEqual(switched.copied,[]);
 assert.equal(switched.removed,0);
 const reopened=createFailedActions274('user|peer|session',[]);
 actualFailedPress274('Copy failed private message',reopened);
 actualFailedPress274('Dismiss failed private message',reopened);
 assert.deepEqual(reopened.copied,[]);
 assert.equal(reopened.removed,0);
});
test('v274 actual old unsent notice actions respect peer, notice and foreground',()=>{
 const current=createFailedActions274();
 actualFailedPress274('Copy earlier unsent private message',current);
 actualFailedPress274('Dismiss earlier unsent private message',current);
 assert.deepEqual(current.copied,['earlier text']);
 assert.equal(current.noticeDismissed,1);
 const switched=createFailedActions274('user|other|session');
 actualFailedPress274('Copy earlier unsent private message',switched);
 actualFailedPress274('Dismiss earlier unsent private message',switched);
 assert.deepEqual(switched.copied,[]);
 assert.equal(switched.noticeDismissed,0);
 const stale=createFailedActions274('user|peer|session',[],null);
 actualFailedPress274('Copy earlier unsent private message',stale);
 assert.equal(stale.copied.length,0);
 const background=createFailedActions274('user|peer|session',undefined,undefined,false);
 actualFailedPress274('Copy earlier unsent private message',background);
 assert.equal(background.copied.length,0);
});

test('v274 source TypeScript and both TSX screens parse cleanly',()=>{
 for(const [name,source,kind] of [
  ['chatFailedActionScope274.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
