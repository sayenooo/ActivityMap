import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canRestoreFailedDraft272} from '../failedDraftRestore272.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../failedDraftRestore272.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const state={
 draft:'',draftReady:true,draftError:false,
 editing:false,sending:false,foreground:true,writable:true,
 scopeCurrent:true,sourceAvailable:true,replyComposerFree:true,
};
const allow=updates=>canRestoreFailedDraft272({...state,...updates});

const section=(code,a,b)=>{
 const i=code.indexOf(a),j=code.indexOf(b,i+a.length);
 assert.ok(i>=0&&j>i,'Source boundaries not found: '+a);
 return code.slice(i,j);
};
const groupRecovery=section(group,"{'delivery' in item && item.delivery === 'failed' && <Pressable",
 '{reactionBusyId128===item.id');
const privateRecovery=section(direct,
 "pending.delivery==='failed'&&<View style={styles.failedBubbleActions131}>",
 '        </React.Fragment>');

test('v273 safely empty composer with no active Reply retains explicit Restore',()=>{
 assert.equal(allow({}),true);
 assert.equal(allow({draft:'   '}),true);
});
test('v273 selected Reply prevents ordinary failed message from inheriting wrong parent',()=>{
 assert.equal(allow({replyComposerFree:false}),false);
});
test('v273 selected Reply prevents a failed Reply from overwriting another parent',()=>{
 assert.equal(allow({replyComposerFree:false,sourceAvailable:true}),false);
});
test('v273 restoring is allowed after deliberate Cancel Reply',()=>{
 assert.equal(allow({replyComposerFree:false}),false);
 assert.equal(allow({replyComposerFree:true}),true);
});
test('v273 missing/untrusted Reply-selection readiness fails closed',()=>{
 for(const value of [undefined,null,1,0,'true','false',{},[],NaN])
  assert.equal(allow({replyComposerFree:value}),false,String(value));
});
test('v273 active editing or unconfirmed network send still takes precedence',()=>{
 assert.equal(allow({editing:true,replyComposerFree:true}),false);
 assert.equal(allow({sending:true,replyComposerFree:true}),false);
 assert.equal(allow({editing:true,replyComposerFree:false}),false);
});
test('v273 parent original must be verified even after selecting no current Reply',()=>{
 assert.equal(allow({sourceAvailable:false,replyComposerFree:true}),false);
 assert.equal(allow({sourceAvailable:true,replyComposerFree:true}),true);
});
test('v273 foreground, current account, writable and hydrated secure draft still gate recovery',()=>{
 for(const key of ['draftReady','foreground','writable','scopeCurrent','sourceAvailable'])
  assert.equal(allow({[key]:false}),false,key);
 assert.equal(allow({draftError:true}),false);
 assert.equal(allow({draft:'new words'}),false);
});
test('v273 group action label offers Copy with a selected Reply',()=>{
 assert.ok(group.includes('const failedAction272='));
 assert.ok(group.includes('replyComposerFree:!replyTo,'));
 assert.ok(groupRecovery.includes("failedAction272==='copy'"));
 assert.ok(groupRecovery.includes('Cancel your current Reply before restoring an unsent message.'));
});
test('v273 group press RECHECKS selected Reply immediately before restoration',()=>{
 assert.ok(groupRecovery.includes('const validRecovery272='));
 assert.ok(groupRecovery.includes('sourceAvailable:currentReplyReady238,replyComposerFree:!replyTo,'));
 const check=groupRecovery.indexOf('if(validRecovery272)');
 const mutation=groupRecovery.indexOf('onDraftChange(item.content)');
 const target=groupRecovery.indexOf('setReplyTo(currentTarget238)');
 assert.ok(check>=0&&mutation>check&&target>check);
});
test('v273 group selected Reply can only Copy without losing draft or outgoing bubble',()=>{
 const copy=groupRecovery.slice(groupRecovery.indexOf('} else {'));
 assert.ok(copy.includes('Clipboard.setStringAsync(item.content'));
 assert.ok(!copy.includes('setReplyTo('));
 assert.ok(!copy.includes('setOutbox('));
 assert.ok(!copy.includes('onDraftChange('));
});
test('v273 private Restore button is disabled when another Reply is selected',()=>{
 assert.ok(privateRecovery.includes('sourceAvailable:originalReady272,replyComposerFree:!replyTo,'));
 assert.ok(privateRecovery.includes('disabled={!canRestore272}'));
 assert.ok(privateRecovery.includes('Cancel your current Reply before restoring an unsent draft.'));
});
test('v273 private press rechecks latest draft, Reply, original and current peer',()=>{
 assert.ok(privateRecovery.includes('draft:latestDraft130.current'));
 assert.ok(privateRecovery.includes('sourceAvailable:stillAvailable272,replyComposerFree:!replyTo,'));
 assert.ok(privateRecovery.includes('latestDirectScope167.current===directScope156'));
 const check=privateRecovery.indexOf('if(!canRestoreFailedDraft272({');
 const mutation=privateRecovery.indexOf('changePrivateDraft130(pending.content)');
 assert.ok(check>=0&&mutation>check);
});
test('v273 private Copy stays available even while Restore disabled',()=>{
 assert.ok(privateRecovery.includes('accessibilityLabel="Copy failed private message"'));
 assert.ok(privateRecovery.includes('Clipboard.setStringAsync(pending.content)'));
 assert.ok(privateRecovery.includes('accessibilityLabel="Dismiss failed private message"'));
});
test('v273 selected Reply cannot trigger an automatic resend in either chat',()=>{
 assert.ok(!groupRecovery.includes('onSend('));
 assert.ok(!privateRecovery.includes('api<DirectMessage>('));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
});
test('v273 the guard is pure and does not store user content or control keyboard',()=>{
 for(const forbidden of ['fetch(', 'api(', 'onSend(', 'setReplyTo(', 'setDraft(',
  'AsyncStorage','SecureStore','Clipboard.', 'Keyboard.dismiss(','.focus('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v273 group/direct/helper all parse without TSX syntax errors',()=>{
 for(const [filename,code,kind] of [
  ['failedDraftRestore272.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(filename,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
 }
});
