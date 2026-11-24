import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canRestoreFailedDraft272} from '../failedDraftRestore272.ts';
import {failedGroupAction201} from '../failedGroupAction201.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../failedDraftRestore272.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const valid={
 draft:'',draftReady:true,draftError:false,editing:false,
 sending:false,foreground:true,writable:true,scopeCurrent:true,
 sourceAvailable:true,replyComposerFree:true,
};
const yes=override=>canRestoreFailedDraft272({...valid,...override});
const segment=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const groupFailed=segment(group,
 "{'delivery' in item && item.delivery === 'failed' && <Pressable",
 '{reactionBusyId128===item.id');
const directFailed=segment(direct,
 "pending.delivery==='failed'&&<View style={styles.failedBubbleActions131}>",
 '        </React.Fragment>');

test('v272 original failed draft with no active edit can be reviewed by Restore',()=>{
 assert.equal(yes({}),true);
 assert.equal(yes({draft:'  \t'}),true);
 assert.equal(failedGroupAction201('',true),'restore');
});
test('v272 active editing always forces Copy, even with an empty ordinary draft',()=>{
 assert.equal(yes({editing:true}),false);
 assert.equal(yes({editing:1}),false);
});
test('v272 newer typing or hidden secure draft never gets overwritten',()=>{
 for(const draft of ['already typing','0','\\n newer',null,undefined,0,{}])
   assert.equal(yes({draft}),false);
});
test('v272 a missing/deleted Reply original cannot be silently converted to plain text',()=>{
 assert.equal(yes({sourceAvailable:false}),false);
 assert.equal(yes({sourceAvailable:undefined}),false);
 assert.equal(failedGroupAction201('',false),'copy');
});
test('v272 read-only or background chat can only Copy',()=>{
 assert.equal(yes({foreground:false}),false);
 assert.equal(yes({writable:false}),false);
});
test('v272 stale group, account, and DM session cannot restore failed text',()=>{
 assert.equal(yes({scopeCurrent:false}),false);
 assert.equal(yes({scopeCurrent:undefined}),false);
});
test('v272 restore needs an unlocked send and hydrated secure draft',()=>{
 assert.equal(yes({sending:true}),false);
 assert.equal(yes({draftReady:false}),false);
 assert.equal(yes({draftError:true}),false);
});
test('v272 untrusted truthy values do not authorize Restore',()=>{
 for(const key of ['draftReady','foreground','writable','scopeCurrent','sourceAvailable']){
  for(const value of ['true',1,{},null,undefined])
   assert.equal(yes({[key]:value}),false,key+': '+String(value));
 }
});
test('v272 null or malformed state rejects recovery',()=>{
 assert.equal(canRestoreFailedDraft272(null),false);
 assert.equal(canRestoreFailedDraft272(undefined),false);
 assert.equal(canRestoreFailedDraft272({}),false);
});
test('v272 helper is pure and never sends or persists content',()=>{
 for(const term of ['onSend(', 'api(', 'fetch(', 'SecureStore', 'AsyncStorage',
   'setDraft(', 'setReplyTo(', 'setOutbox(', 'Clipboard.', '.focus('])
   assert.ok(!helper.includes(term),term);
});
test('v272 group failed bubble shows Copy when editing or stale',()=>{
 assert.ok(group.includes('const failedAction272=failedGroupAction201('));
 assert.ok(group.includes('editing:!!editingMessage,sending:busy,foreground:isForeground'));
 assert.ok(group.includes("accessibilityLabel={failedAction272==='copy'"));
 assert.ok(groupFailed.includes("failedAction272==='copy'"));
 assert.ok(groupFailed.includes("'Copy unsent text':'Restore unsent draft'"));
});
test('v272 group press revalidates availability and session before mutation',()=>{
 assert.ok(groupFailed.includes('const currentTarget238=item.reply_to_id==null?null:'));
 assert.ok(groupFailed.includes("failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'"));
 assert.ok(groupFailed.includes('canRestoreFailedDraft272({'));
 assert.ok(groupFailed.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(groupFailed.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(groupFailed.indexOf('if(validRecovery272)')<
   groupFailed.indexOf('onDraftChange(item.content)'));
});
test('v272 group copy path does not clear outbox or change draft',()=>{
 const copy=groupFailed.slice(groupFailed.indexOf('} else {'));
 assert.ok(copy.includes('Clipboard.setStringAsync(item.content'));
 assert.ok(!copy.includes('setOutbox('));
 assert.ok(!copy.includes('onDraftChange('));
 assert.ok(!copy.includes('setReplyTo('));
});
test('v272 private Restore disabled while Edit or missing original, Copy preserved',()=>{
 assert.ok(directFailed.includes('editing:!!editingMessage,sending:sending||mutating'));
 assert.ok(directFailed.includes('!!(original272&&!original272.deleted_at)'));
 assert.ok(directFailed.includes('disabled={!canRestore272}'));
 assert.ok(directFailed.includes('accessibilityLabel="Copy failed private message"'));
 assert.ok(directFailed.includes('Original Reply unavailable. Copy the failed text instead.'));
});
test('v272 private press uses latest draft and current committed conversation',()=>{
 const press=directFailed.slice(directFailed.indexOf('onPress={()=>{'));
 assert.ok(press.includes('draft:latestDraft130.current'));
 assert.ok(press.includes('latestDirectScope167.current===directScope156'));
 assert.ok(press.indexOf('if(!canRestoreFailedDraft272(')<
  press.indexOf('changePrivateDraft130(pending.content)'));
 assert.ok(press.includes('if(currentOriginal272)setReplyTo(currentOriginal272)'));
});
test('v272 private unavailable Reply leaves pending row and its text intact',()=>{
 assert.ok(directFailed.includes('sourceAvailable:stillAvailable272'));
 const guard=directFailed.indexOf('if(!canRestoreFailedDraft272(');
 const after=directFailed.indexOf('changePrivateDraft130(pending.content)');
 assert.ok(guard>=0&&after>guard);
 assert.ok(directFailed.includes('setPendingDirect131(rows=>rows.filter(row=>row.id!==pending.id))'));
});
test('v272 group and private still have explicit Send and never auto-resend',()=>{
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(!groupFailed.includes('onSend('));
 assert.ok(!directFailed.includes('api<DirectMessage>('));
});
test('v272 TS/TSX parsing of both chat screens and helper',()=>{
 for(const [name,source,kind] of [
  ['failedDraftRestore272.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
