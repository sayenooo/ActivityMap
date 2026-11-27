import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {messageSwipe128,quickHeartAllowed128} from '../messageGestures128.ts';

const read=(p)=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const helper=read('../messageGestures128.ts');

test('v128 horizontal swipe right chooses reply, left chooses a heart',()=>{
 assert.equal(messageSwipe128(85,0,true,true),'reply');
 assert.equal(messageSwipe128(-85,0,true,true),'heart');
 assert.equal(messageSwipe128(65,0,true,true),'reply');
 assert.equal(messageSwipe128(-65,0,true,true),'heart');
});
test('v128 vertical scrolling never sends reactions or replies',()=>{
 assert.equal(messageSwipe128(8,140,true,true),null);
 assert.equal(messageSwipe128(-12,-100,true,true),null);
 assert.equal(messageSwipe128(95,45,true,true),null);
 assert.equal(messageSwipe128(-95,-45,true,true),null);
});
test('v128 slow taps and short drags cannot trigger a gesture',()=>{
 for(const dx of [-64,-20,0,20,64])
  assert.equal(messageSwipe128(dx,4,true,true),null);
});
test('v128 diagonal drags do not hijack vertical chat movement',()=>{
 assert.equal(messageSwipe128(-70,44,true,true),null);
 assert.equal(messageSwipe128(70,-44,true,true),null);
 assert.equal(messageSwipe128(-110,70,true,true),null);
});
test('v128 permissions separately gate reply and quick reaction',()=>{
 assert.equal(messageSwipe128(90,0,false,true),null);
 assert.equal(messageSwipe128(-90,0,true,false),null);
 assert.equal(messageSwipe128(-90,0,false,true),'heart');
 assert.equal(messageSwipe128(90,0,true,false),'reply');
});
test('v128 corrupt gesture positions are ignored',()=>{
 for(const value of [NaN,Infinity,-Infinity,null,undefined,'100',{},[]]){
  assert.equal(messageSwipe128(value,0,true,true),null);
  assert.equal(messageSwipe128(0,value,true,true),null);
 }
});
test('v128 quick heart requires a confirmed undeleted message',()=>{
 assert.equal(quickHeartAllowed128({id:'11111111-1111-4111-8111-111111111111'}),true);
 assert.equal(quickHeartAllowed128({id:'local-1'}),false);
 assert.equal(quickHeartAllowed128({id:'11111111-1111-4111-8111-111111111111',deleted_at:'2026-01-01'}),false);
 assert.equal(quickHeartAllowed128({id:''}),false);
 assert.equal(quickHeartAllowed128({id:'x'.repeat(129)}),false);
 assert.equal(quickHeartAllowed128(null),false);
});
test('v128 group keeps existing reply on right swipe and adds heart on left',()=>{
 assert.ok(group.includes('const gesture=messageSwipe128(dx,dy,'));
 assert.ok(group.includes("if(gesture==='reply'){"));
 assert.ok(group.includes('setReplyTo(item); setActionMessage(null);'));
 assert.ok(group.includes("}else if(gesture==='heart'){"));
 assert.ok(group.includes("void reactToMessage(item.id,'❤️',true)"));
});
test('v128 group gestures cannot override a long press or cause edit on release',()=>{
 assert.ok(group.includes('if (!origin || longPressHandled.current || multiTouch239.current ||'));
 assert.ok(group.includes("item.id.startsWith('local-')){"));
 assert.ok(group.includes('interruptTextTap239();'));
 assert.ok(group.includes('swipeHandled.current=true;'));
 assert.ok(group.includes('if(swipeHandled.current||longPressHandled.current)'));
 assert.ok(group.includes('onPress={()=>beginGroupEdit(actionMessage)}'));
});
test('v128 group quick heart is only possible through writable, verified server messages',()=>{
 assert.ok(group.includes('writable&&!!onReact&&!reactionLocked218&&quickHeartReady240&&'));
 assert.ok(group.includes('messagesById.get(messageId)'));
 assert.ok(group.includes('groupReactionEnabled206(chat.status,isForeground,authenticatedReact206,'));
 assert.ok(group.includes('reactionLock128.current={revision:revision203,messageId};'));
 assert.ok(group.includes('reactionLock128.current=releaseGroupReaction218('));
 assert.ok(group.includes('currentGroupSend202(revision203,reactionOwner218.current)'));
 assert.ok(group.includes('reactionOwner218.current.scope!==reactionScope218'));
});
test('v128 reaction failure never creates a fake optimistic count',()=>{
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('api('));
 assert.ok(group.includes('const success=await onReact(messageId,emoji,quickAdd240)'));
 assert.ok(!group.includes('setOutbox(previous => previous.map(message => message.id === messageId'));
 assert.ok(dm.includes('safeDirectReactions(saved.reactions)'));
 assert.ok(dm.includes("saved?.message_id!==target282.id"));
});
test('v128 DM left swipe reuses the authenticated reaction API and guards edit',()=>{
 assert.ok(dm.includes('const gesture=messageSwipe128(dx,dy,!message.deleted_at,'));
 assert.ok(dm.includes("if(gesture==='reply'){"));
 assert.ok(dm.includes('action.reply(message)'));
 assert.ok(dm.includes("}else if(gesture==='heart'){"));
 assert.ok(dm.includes("void action.react(message,'❤️')"));
 assert.ok(dm.includes('dmSwipeHandled.current=true'));
 assert.ok(dm.includes('if(dmSwipeHandled.current||dmLongPressHandled.current)'));
 assert.ok(dm.includes('reactionLock.current'));
});
test('v128 controls explain gesture and show correct accessibility state',()=>{
 assert.ok(group.includes("const gesture=messageSwipe128(dx,dy,"));
 assert.ok(dm.includes("const gesture=messageSwipe128(dx,dy,"));
 assert.ok(group.includes('accessibilityState={{selected:reaction.mine,disabled:!canReactRow206}}'));
 assert.ok(dm.includes('accessibilityState={{selected:reaction.mine,disabled}}'));
 assert.ok(dm.includes('disabled={disabled} onPress={()=>void reactToDirectMessage(message,reaction.emoji)}'));
 assert.ok(dm.includes('message={message} mine={mine} disabled={!!reactionBusyId}'));
 assert.ok(group.includes("'Tap to remove your reaction':'Tap to react'"));
 assert.ok(dm.includes("'Tap to remove your reaction':'Tap to react'"));
});
test('v128 preserves existing six supported reactions and account isolation',()=>{
 assert.ok(group.includes('REACTION_EMOJIS.map(emoji =>'));
 assert.ok(dm.includes('REACTION_EMOJIS.map(emoji=>'));
 assert.ok(group.includes('groupReactionLocked218(reactionLock128.current,reactionOwner218.current.revision)'));
 assert.ok(dm.includes('reactionLock.current=true;'));
 assert.ok(group.includes('},[activityId,userId,authToken]);'));
 assert.ok(dm.includes('const current=instance.current;'));
});
test('v128 group, DM and helper still parse as TypeScript',()=>{
 for(const [name,source,kind] of [
  ['messageGestures128.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
