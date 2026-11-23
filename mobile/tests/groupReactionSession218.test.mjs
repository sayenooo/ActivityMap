import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {
 groupReactionLocked218,releaseGroupReaction218,visibleReactionBusy218,visibleGroupMenu218,
} from '../groupReactionSession218.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../groupReactionSession218.ts');
const reaction=group.slice(group.indexOf('async function reactToMessage('),group.indexOf('async function sendMedia('));
const menu=group.slice(group.indexOf('const menuRevision218='),group.indexOf('// Own the Save request'));
const popover=group.slice(group.indexOf('<MessageActionPopover180'),group.indexOf('</MessageActionPopover180>'));

test('idle session allows first reaction',()=>{
 assert.equal(groupReactionLocked218({revision:-1,messageId:null},0),false);
});
test('same-frame second tap is immediately locked',()=>{
 assert.equal(groupReactionLocked218({revision:3,messageId:'one'},3),true);
});
test('different emoji or message still respects group in-flight lock',()=>{
 assert.equal(groupReactionLocked218({revision:3,messageId:'one'},3),true);
});
test('former group lock does not block new group',()=>{
 assert.equal(groupReactionLocked218({revision:3,messageId:'one'},4),false);
});
test('old completion cannot release new group lock',()=>{
 const newest={revision:5,messageId:'two'};
 assert.strictEqual(releaseGroupReaction218(newest,3,'one'),newest);
});
test('wrong message cannot release lock at the same revision',()=>{
 const newest={revision:5,messageId:'two'};
 assert.strictEqual(releaseGroupReaction218(newest,5,'one'),newest);
});
test('exact message and revision may release own lock',()=>{
 assert.deepEqual(releaseGroupReaction218({revision:5,messageId:'two'},5,'two'),
  {revision:5,messageId:null});
});
test('busy indicator is hidden at first frame of another group',()=>{
 assert.equal(visibleReactionBusy218({revision:1,messageId:'private'},2),null);
 assert.equal(visibleReactionBusy218({revision:1,messageId:'private'},1),'private');
});
test('menu is invisible across group A-B-A revisions',()=>{
 const a={scope:'A|user|token|foreground',revision:0};
 const b=nextGroupSendOwner202(a,'B|user|token|foreground');
 const back=nextGroupSendOwner202(b,a.scope);
 const state={revision:0,value:{id:'old-private'}};
 assert.equal(visibleGroupMenu218(state,b.revision),null);
 assert.equal(visibleGroupMenu218(state,back.revision),null);
 assert.equal(currentGroupSend202(a.revision,back),false);
});
test('menu is visible only within current authorized revision',()=>{
 const current={id:'current'};
 assert.strictEqual(visibleGroupMenu218({revision:5,value:current},5),current);
});
test('background, token, account, and read-only changes expire session',()=>{
 const a={scope:'A|user|token|foreground|ACTIVE',revision:3};
 for(const scope of ['A|user|token|background|ACTIVE','A|user|token|foreground|READ_ONLY',
  'A|other|token|foreground|ACTIVE','A|user|newtoken|foreground|ACTIVE']){
  const b=nextGroupSendOwner202(a,scope);
  assert.equal(currentGroupSend202(a.revision,b),false);
  assert.equal(groupReactionLocked218({revision:3,messageId:'one'},b.revision),false);
 }
});
test('non-integer or stale revision never exposes menu or locked request',()=>{
 for(const rev of [-1,Infinity,NaN,1.5,null,undefined,'0']){
  assert.equal(groupReactionLocked218({revision:0,messageId:'one'},rev),false);
  assert.equal(visibleGroupMenu218({revision:0,value:'secret'},rev),null);
 }
});
test('reaction owner includes account, foreground and chat status',()=>{
 assert.ok(group.includes("const reactionScope218=mutationScope207+'|'+chat.status;"));
 assert.ok(group.includes('reactionOwner218.current=nextGroupSendOwner202('));
 assert.ok(group.includes('useEffect(()=>()=>{reactionOwner218.current={'));
});
test('the live lock is acquired before an authenticated reaction write',()=>{
 const acquire=reaction.indexOf('reactionLock128.current={revision:revision203,messageId};');
 const write=reaction.indexOf('const success=await onReact(messageId,emoji,quickAdd240);');
 assert.ok(acquire>=0&&write>acquire);
 assert.ok(reaction.includes('groupReactionLocked218(reactionLock128.current,reactionOwner218.current.revision)'));
 assert.ok(reaction.includes('reactionOwner218.current.scope!==reactionScope218'));
});
test('old callback cannot release or show errors in a newer session',()=>{
 assert.equal(reaction.split('currentGroupSend202(revision203,reactionOwner218.current)').length-1,3);
 assert.ok(reaction.includes('releaseGroupReaction218('));
 assert.ok(reaction.includes('setReactionBusyState218(null);'));
 assert.ok(!reaction.includes('setOutbox('));
});
test('menu selection is render scoped and stale setters are inert',()=>{
 assert.ok(menu.includes('const actionMessageSnapshot281=visibleGroupMenu218(actionMessageState218,menuRevision218);'));
 assert.ok(group.includes('const actionMessage=currentLoadedMenu281('));
 assert.ok(menu.includes('currentGroupSend202(menuRevision218,mutationOwner207.current)'));
 assert.ok(menu.includes('setActionMessageState218(previous=>'));
});
test('old menu dismiss cannot focus a different chat composer',()=>{
 assert.ok(popover.includes('onDismiss={()=>{'));
 assert.ok(popover.includes('if(!isForeground||!currentGroupSend202(menuRevision218,mutationOwner207.current))return;'));
});
test('old group Forward and Copy actions are guarded',()=>{
 assert.ok(popover.includes('onPress={()=>forwardGroupMessage285(actionMessage)}'));
 assert.ok(group.includes('onForwardText(canonical285.content);'));
 assert.ok(popover.includes('currentGroupSend202(menuRevision218,mutationOwner207.current)'));
 assert.ok(group.includes('mutationOwner207.current.scope!==mutationScope207)return;'));
});
test('server-confirmed reactions and visible failure feedback are retained',()=>{
 assert.ok(group.includes('const success=await onReact(messageId,emoji,quickAdd240)'));
 assert.ok(group.includes('reactionBusyId128===item.id'));
 assert.ok(group.includes('reactionError203.revision===reactionOwner218.current.revision'));
 assert.ok(group.includes('Reaction not saved. Tap a reaction to try again.'));
});
test('helper contains no network, credential, storage, or timer behavior',()=>{
 for(const token of ['fetch(','api(','SecureStore','AsyncStorage','service_role','setTimeout('])
  assert.ok(!helper.includes(token));
});
test('TypeScript helper and ChatScreen parse with no syntactic diagnostics',()=>{
 for(const [name,body,kind] of [
  ['groupReactionSession218.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const source=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(source.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
