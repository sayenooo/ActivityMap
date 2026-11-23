import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupComposerOriginal264} from '../groupComposerOriginal264.ts';
const source=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const helper=source('../groupComposerOriginal264.ts');
const screen=source('../ChatScreen.tsx');
const message=(id,extra={})=>({
 id,sender_id:'member',content:'Message',sent_at:'2026-11-23T08:00:00Z',...extra,
});

test('v264 confirmed selected original in visible current group can be visited',()=>{
 const confirmed=message('good');
 assert.equal(groupComposerOriginal264(
   {...confirmed,content:'stale quote'},[confirmed],[confirmed],true),'good');
});
test('v264 a missing current-group original disables jump',()=>{
 const original=message('group-a');
 assert.equal(groupComposerOriginal264(original,[message('group-b')],
   [original],true),null);
});
test('v264 an original removed from visible rows is not jumpable',()=>{
 const original=message('a');
 assert.equal(groupComposerOriginal264(original,[original],[message('b')],true),null);
});
test('v264 deleted target cannot be visited even when its row exists',()=>{
 const original=message('a');
 assert.equal(groupComposerOriginal264(original,[message('a',{deleted_at:'now'})],
   [original],true),null);
 assert.equal(groupComposerOriginal264(original,[original],
   [message('a',{deleted_at:'now'})],true),null);
});
test('v264 optimistic-only local reply targets never authorize a jump',()=>{
 const original=message('local-1234');
 assert.equal(groupComposerOriginal264(original,[original],[original],true),null);
});
test('v264 no reply selection or no confirmed group list produces no target',()=>{
 const original=message('a');
 assert.equal(groupComposerOriginal264(null,[original],[original],true),null);
 assert.equal(groupComposerOriginal264(original,null,[original],true),null);
 assert.equal(groupComposerOriginal264(original,[original],null,true),null);
});
test('v264 stale background callback cannot navigate even when target exists',()=>{
 const original=message('a');
 assert.equal(groupComposerOriginal264(original,[original],[original],false),null);
});
test('v264 malformed IDs and invalid sender do not authorize jump',()=>{
 for(const id of [null,42,'','x'.repeat(129)]){
  const original=message(id);
  assert.equal(groupComposerOriginal264(original,[original],[original],true),null);
 }
 const noSender=message('x',{sender_id:''});
 assert.equal(groupComposerOriginal264(noSender,[noSender],[noSender],true),null);
});
test('v264 pure resolver never mutates loaded messages or submitted draft',()=>{
 const current=Object.freeze(message('a'));
 const confirmed=Object.freeze([current]);
 const visible=Object.freeze([current]);
 assert.equal(groupComposerOriginal264(current,confirmed,visible,true),'a');
 assert.equal(current.content,'Message');
});
test('v264 group composer presents accessible 48pt tap and separate cancel',()=>{
 assert.ok(screen.includes('onPress={jumpToComposerOriginal264}'));
 assert.ok(screen.includes("accessibilityLabel={composerOriginal264"));
 assert.ok(screen.includes('accessibilityState={{disabled:!composerOriginal264}}'));
 assert.ok(screen.includes('disabled={!composerOriginal264}'));
 assert.ok(screen.includes("composerReplyTap264:{minHeight:48"));
 assert.ok(screen.includes('onPress={() => setReplyTo(null)}'));
 assert.ok(screen.includes("' · View original ›'"));
});
test('v264 actual jump verifies session owner and current reply at tap time',()=>{
 const start=screen.indexOf('  function jumpToComposerOriginal264(){');
 const end=screen.indexOf('  function jumpToGroupDay141(',start);
 const body=screen.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(body.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(body.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(body.includes('groupComposerOriginal264('));
 assert.ok(body.includes('closeSearch()'));
 assert.ok(body.includes('Keyboard.dismiss()'));
 assert.ok(body.includes('scrollToReplyRow127(original)'));
 assert.ok(body.indexOf('closeSearch()')<body.indexOf('scrollToReplyRow127(original)'));
 for(const bad of ['setReplyTo(null)','onSend(', 'onDraftChange(', 'setDraft(', 'fetch('])
  assert.ok(!body.includes(bad),bad);
});
test('v264 composer navigation does not replace existing quote or failed-send recovery',()=>{
 assert.ok(screen.includes('const replyState200=useMemo(()=>groupReplyState200(replyTo,messages),[replyTo,messages]);'));
 assert.ok(screen.includes('const composerOriginal264=groupComposerOriginal264('));
 assert.ok(screen.includes('const replyTo=visibleGroupReply217('));
 assert.ok(screen.includes('replyHighlightId127===item.id&&styles.replyTargetHighlight127'));
 assert.ok(screen.includes('pendingReplyScroll127.current={id,scope:photoScope124,retries:0}'));
 assert.ok(screen.includes('replyUnavailable200&&styles.replyUnavailable200'));
});
test('v264 resolver and group chat parse without TypeScript syntax errors',()=>{
 for(const [path,body,kind] of [
  ['groupComposerOriginal264.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(path,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],path);
 }
});
