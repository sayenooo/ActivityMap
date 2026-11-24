import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupQuickHeartAllowed203} from '../groupQuickHeart203.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const source=read('../groupQuickHeart203.ts');
const verified={id:'a-confirmed-id',deleted_at:null,reactions:[]};

test('v203 double tap and left swipe add a heart to a real unreacted text message',()=>{
  assert.equal(groupQuickHeartAllowed203(verified,false),true);
  assert.equal(groupQuickHeartAllowed203({...verified,reactions:null},false),true);
  assert.equal(groupQuickHeartAllowed203({...verified,reactions:[
    {emoji:'👍',mine:true},{emoji:'❤️',mine:false}
  ]},false),true);
});

test('v203 gestures never accidentally remove an existing own heart',()=>{
  for(const reactions of [
    [{emoji:'❤️',mine:true}],
    [{emoji:'🔥',mine:false},{emoji:'❤️',mine:true}],
  ])assert.equal(groupQuickHeartAllowed203({...verified,reactions},false),false);
});

test('v203 media, GIF, deleted and optimistic messages require deliberate long press',()=>{
  for(const example of [
    {...verified,media:{kind:'photo'}},
    {...verified,media:{kind:'video'}},
    {...verified,deleted_at:'2026-11-22T14:00:00Z'},
    {...verified,id:'local-5'},
    {...verified,id:''},
    {...verified,id:'x'.repeat(129)},
  ])assert.equal(groupQuickHeartAllowed203(example,false),false);
  assert.equal(groupQuickHeartAllowed203(verified,true),false);
});

test('v203 malformed message and reaction payloads fail closed',()=>{
  assert.equal(groupQuickHeartAllowed203(null,false),false);
  assert.equal(groupQuickHeartAllowed203(undefined,false),false);
  assert.equal(groupQuickHeartAllowed203({...verified,reactions:{}},false),false);
  assert.equal(groupQuickHeartAllowed203({...verified,reactions:'❤️'},false),false);
});

test('v203 both quick gestures use the same add-only gate',()=>{
  const uses=screen.match(/groupQuickHeartAllowed203\(item,isSafeGifUrl\(item.content\)\)/g)||[];
  assert.equal(uses.length,2,'both double tap and left swipe are guarded');
  assert.ok(screen.includes('const mayHeart199=writable&&!!onReact&&!reactionLocked218&&'));
  assert.ok(screen.includes("if(tap199.heart)void reactToMessage(item.id,'❤️',true)"));
  assert.ok(screen.includes("}else if(gesture==='heart'){"));
  assert.ok(screen.includes("void reactToMessage(item.id,'❤️',true)"));
  assert.ok(screen.includes('reactionLock128.current={revision:revision203,messageId};'));
});

test('v203 current group gives visible reaction pending and dismissible failure feedback',()=>{
  for(const snippet of [
    'const [reactionError203,setReactionError203]=useState<',
    "setReactionError203({id:messageId,revision:revision203})",
    'reactionBusyId128===item.id',
    'Updating reaction…',
    'Reaction not saved · Dismiss',
    'accessibilityLabel="Dismiss reaction error"',
    'currentGroupSend202(revision203,reactionOwner218.current)',
    'reactionError203.revision===reactionOwner218.current.revision',
    'setReactionError203(null);',
  ])assert.ok(screen.includes(snippet),snippet);
});

test('v203 a failed reaction in the long-press popover remains visibly retryable',()=>{
  const menu=screen.slice(screen.indexOf('<MessageActionPopover180'),
    screen.indexOf('</MessageActionPopover180>'));
  assert.ok(menu.includes('reactionError203?.id===actionMessage.id'));
  assert.ok(menu.includes('reactionError203.revision===reactionOwner218.current.revision'));
  assert.ok(menu.includes('Reaction not saved. Tap a reaction to try again.'));
  assert.ok(menu.includes('accessibilityLiveRegion="polite"'));
  assert.ok(menu.includes('REACTION_EMOJIS.map(emoji =>'));
  assert.ok(screen.includes('reactionMenuError203:{fontSize:12'));
});

test('v203 A-B-A late reactions cannot clear a different session lock or show failure',()=>{
  const start=screen.indexOf('async function reactToMessage(messageId: string, emoji: string, quickAdd240=false)');
  const end=screen.indexOf('async function sendMedia(content: string)',start);
  const fn=screen.slice(start,end);
  assert.ok(fn.includes('const revision203=reactionOwner218.current.revision;'));
  assert.equal((fn.match(/currentGroupSend202\(revision203,reactionOwner218.current\)/g)||[]).length,3);
  assert.ok(fn.includes('reactionOwner218.current.scope!==reactionScope218'));
  assert.ok(!fn.includes('setOutbox('));
  assert.ok(!fn.includes('setTimeout('));
});

test('v203 helper and chat source retain valid TS/TSX syntax',()=>{
  for(const [name,sourceText,kind] of [
    ['groupQuickHeart203.ts',source,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,sourceText,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
