import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {failedGroupAction201,failedGroupActionLabel201} from '../failedGroupAction201.ts';
import {groupReplyState200} from '../groupReplyState200.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const action=read('../failedGroupAction201.ts');
const old=read('./failedGroupAction201.test.mjs');
const msg={id:'original',sender_id:'member',content:'Source text',deleted_at:null};
const available=(id,rows)=>id==null||groupReplyState200({id},rows).status==='ready';

test('v238 ordinary failed sends remain restorable with an empty draft',()=>{
 assert.equal(failedGroupAction201('',available(null,[])),'restore');
 assert.equal(failedGroupAction201(' ',available(undefined,[])),'restore');
 assert.equal(failedGroupActionLabel201('',true),'Restore unsent message');
});
test('v238 confirmed Reply source remains attached to restored text',()=>{
 assert.equal(available('original',[msg]),true);
 assert.strictEqual(groupReplyState200({id:'original'},[msg]).target,msg);
 assert.equal(failedGroupAction201('',available('original',[msg])),'restore');
});
test('v238 a deleted source forces Copy instead of silent plain-text restore',()=>{
 const rows=[{...msg,deleted_at:'2026-11-23T12:00:00Z'}];
 assert.equal(available('original',rows),false);
 assert.equal(failedGroupAction201('',available('original',rows)),'copy');
 assert.equal(failedGroupActionLabel201('',false),'Copy unsent message');
});
test('v238 vanished or different-group source also forces Copy',()=>{
 assert.equal(available('original',[]),false);
 assert.equal(available('original',[{...msg,id:'other'}]),false);
 assert.equal(failedGroupAction201('',false),'copy');
});
test('v238 malformed or optimistic Reply source cannot be restored',()=>{
 for(const id of ['', 'local-optimistic', 'x'.repeat(129), 123]){
  assert.equal(available(id,[msg]),false);
 }
});
test('v238 a newer draft always chooses Copy even when original is valid',()=>{
 for(const draft of ['new typing','  x','hello\\nnew']){
  assert.equal(failedGroupAction201(draft,true),'copy');
  assert.equal(failedGroupAction201(draft,false),'copy');
 }
});
test('v238 an unavailable source cannot be overridden by whitespace draft',()=>{
 for(const draft of ['', '   ','\\n\\t']){
  assert.equal(failedGroupAction201(draft,false),'copy');
 }
});
test('v238 unexpected availability values fail closed',()=>{
 for(const value of [null,undefined,0,1,'true',{},[]]){
  assert.equal(failedGroupAction201('',value),'copy');
 }
});
test('v238 failed bubble labels follow current authenticated Reply availability',()=>{
 assert.ok(group.includes("item.reply_to_id!=null)"));
 assert.ok(group.includes('groupReplyState200({id:item.reply_to_id},messages).target'));
 assert.ok(group.includes('const failedReplyReady238=item.reply_to_id==null||!!failedReplyTarget238;'));
 assert.ok(group.includes("accessibilityLabel={failedAction272==='copy'"));
 assert.ok(group.includes('The original reply is unavailable. Copy the text without changing your draft'));
 assert.ok(group.includes('sourceAvailable:failedReplyReady238'));
});
test('v238 press rechecks original immediately before restoring',()=>{
 const block=group.slice(group.indexOf("{'delivery' in item && item.delivery === 'failed' && <Pressable"),
  group.indexOf('          {!!item.reactions?.length && <View'));
 assert.ok(block.includes('const currentTarget238=item.reply_to_id==null?null:'));
 assert.ok(block.includes('const currentReplyReady238=item.reply_to_id==null||!!currentTarget238;'));
 assert.ok(block.includes("failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'"));
 assert.ok(block.includes('setReplyTo(currentTarget238)'));
 assert.ok(block.includes('Clipboard.setStringAsync(item.content'));
});
test('v238 unavailable Reply only copies; never erases pending bubble or draft',()=>{
 const block=group.slice(group.indexOf("{'delivery' in item && item.delivery === 'failed' && <Pressable"),
  group.indexOf('          {!!item.reactions?.length && <View'));
 const copy=block.slice(block.indexOf('} else {'));
 assert.ok(copy.includes('Clipboard.setStringAsync(item.content'));
 assert.ok(!copy.includes('setOutbox('));
 assert.ok(!copy.includes('onDraftChange('));
 assert.ok(!copy.includes('onSend('));
 assert.ok(group.includes('Not confirmed. Check the chat before sending again.'));
});
test('v238 existing v201 tests use safer current-target restoration',()=>{
 assert.ok(old.includes('setReplyTo(currentTarget238)'));
 assert.ok(old.includes("failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'"));
});
test('v238 pure helper and screen parse as TS/TSX',()=>{
 for(const [name,src,kind] of [
  ['failedGroupAction201.ts',action,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
