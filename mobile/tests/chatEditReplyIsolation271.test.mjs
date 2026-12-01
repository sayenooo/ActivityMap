import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const windows=read('../../scripts/verify_windows.ps1');
const syntax=read('../../scripts/check_mobile_test_syntax.cjs');

function section(src,start,end){
 const a=src.indexOf(start),b=src.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'Expected source section: '+start);
 return src.slice(a,b);
}
const groupSwipe=section(group,"if(gesture==='reply'){","}else if(gesture==='heart'){");
const dmSwipe=section(direct,"if(gesture==='reply'){","}else if(gesture==='heart'){");
const dmReply=section(direct,'  function beginDirectReply(', '  function beginDirectEdit(');
const groupMenu=section(group,
 'accessibilityLabel="Group message context menu"',
 '    </MessageActionPopover180>');
const dmMenu=section(direct,
 'accessibilityLabel="Private message context menu"',
 '    </MessageActionPopover180>');

test('v271 a group swipe during active Edit is a no-op before selecting Reply',()=>{
 assert.ok(groupSwipe.includes('if(editingMessage)return;'));
 assert.ok(groupSwipe.indexOf('if(editingMessage)return;')<
   groupSwipe.indexOf('setReplyTo(item);'));
 assert.ok(groupSwipe.indexOf('if(editingMessage)return;')<
   groupSwipe.indexOf('swipeHandled.current=true;'));
});
test('v271 a group swipe during Edit cannot discard unsaved Edit text',()=>{
 assert.ok(!groupSwipe.includes('setEditingMessage(null)'));
 assert.ok(!groupSwipe.includes("setEditingText('')"));
 assert.ok(!groupSwipe.includes('editIntentRevision270.current+=1'));
});
test('v271 ordinary group swipe still opens Reply and focuses composer',()=>{
 assert.ok(groupSwipe.includes('setReplyTo(item); setActionMessage(null);'));
 assert.ok(groupSwipe.includes('replyComposerRef183.current?.focus();'));
});
test('v271 group context menu hides Reply while an Edit exists',()=>{
 assert.ok(groupMenu.includes('writable&&!editingMessage&&!actionMessage.deleted_at&&<Pressable'));
 assert.ok(groupMenu.includes('if(editingMessage)return;'));
 assert.ok(groupMenu.includes('setReplyTo(original286);setActionMessage(null);'));
});
test('v271 group Edit remains available and independently cancellable',()=>{
 assert.ok(groupMenu.includes('onPress={()=>beginGroupEdit(actionMessage)}'));
 assert.ok(group.includes('accessibilityLabel="Cancel group message edit"'));
 assert.ok(group.includes('onPress={()=>void saveGroupEdit()}'));
});
test('v271 a private swipe during active Edit never selects Reply',()=>{
 assert.ok(dmSwipe.includes('if(editingMessage)return;'));
 assert.ok(dmSwipe.indexOf('if(editingMessage)return;')<
   dmSwipe.indexOf('dmSwipeHandled.current=true;'));
});
test('v271 direct Reply handler rejects stale row calls while editing',()=>{
 assert.ok(dmReply.includes('if(editingMessage||!original286||sending||!isForeground||'));
 assert.ok(dmReply.includes('latestDirectScope167.current!==directScope156'));
 assert.ok(dmReply.indexOf('if(editingMessage||')<
   dmReply.indexOf('setReplyTo(original286);'));
});
test('v271 private context menu hides Reply while editing',()=>{
 assert.ok(dmMenu.includes('!editingMessage&&<Pressable'));
 assert.ok(dmMenu.includes('onPress={()=>beginDirectReply(selectedMessage,true)}'));
});
test('v271 ordinary private swipe and Reply focus remain intact',()=>{
 assert.ok(dmSwipe.includes('action?.scope===directScope156)action.reply(message);'));
 assert.ok(dmReply.includes('if(!fromContextMenu)replyComposerRef183.current?.focus();'));
 assert.ok(dmReply.includes('setReplyTo(original286);setSelectedMessage(null);setEditingMessage(null);'));
});
test('v271 Save/Cancel Edit and encrypted unsent composer drafts remain unchanged',()=>{
 assert.ok(group.includes('value={composerValue243}'));
 assert.ok(direct.includes('value={composerValue131} onChangeText={changePrivateDraft130}'));
 assert.ok(group.includes('cancelEditFocus268.current={'));
 assert.ok(direct.includes('cancelEditFocus268.current={'));
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
});
test('v271 group reply gestures still require writable and non-deleted original',()=>{
 assert.ok(group.includes('writable&&!item.deleted_at,'));
 assert.ok(group.includes('writable&&!editingMessage&&!actionMessage.deleted_at&&<Pressable'));
});
test('v271 private reply still rejects deleted and stale conversations',()=>{
 assert.ok(dmReply.includes('if(editingMessage||!original286||sending||!isForeground||'));
 assert.ok(dmReply.includes('resolveDirectMenuAction284(message)'));
 assert.match(dmReply,/currentDirectReaction282\(message,committedReaction282\.current\.rows,\s*directScope156,committedReaction282\.current\.scope,isForeground\)/);
 assert.ok(read('../currentDirectReaction282.ts').includes('!!current.deleted_at)return null;'));
 assert.ok(dmReply.includes('latestDirectScope167.current!==directScope156'));
});
test('v271 Windows local gate requires the exact draft feature branch only when opted in',()=>{
 assert.ok(windows.includes('[switch]$RequireChatBranchV271'));
 assert.ok(windows.includes('if ($RequireChatBranchV271) {'));
 assert.ok(windows.includes('$currentBranch271.Trim() -ne $chatFeatureBranch192'));
 assert.ok(windows.includes('WRONG CHAT BRANCH'));
 assert.ok(windows.includes('$checkedCommit271'));
 assert.ok(!windows.includes('git reset'));
 assert.ok(!windows.includes('git checkout -f'));
});
test('v271 Windows preflight checks test syntax before npm dependencies',()=>{
 const syntaxCall=windows.indexOf("Dependency-free syntax check for every mobile test");
 const install=windows.indexOf("Invoke-Checked 'Install Expo mobile dependencies'");
 assert.ok(syntaxCall>0&&install>syntaxCall);
 assert.ok(windows.includes('scripts\\check_mobile_test_syntax.cjs'));
 assert.ok(windows.includes("Invoke-Checked 'Mobile TypeScript check'"));
 assert.ok(windows.includes("Invoke-Checked 'Mobile unit tests'"));
 assert.ok(syntax.includes("spawnSync(process.execPath,['--check',source]"));
});
test('v271 code and test module parse as TSX/ESM',()=>{
 const testText=read('./chatEditReplyIsolation271.test.mjs');
 const files=[
 ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ['chatEditReplyIsolation271.test.mjs',testText,ts.ScriptKind.JS],
 ];
 for(const [name,source,kind] of files){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(x=>
    ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
