import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupReactionEnabled206} from '../groupReactionEnabled206.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const helper=read('../groupReactionEnabled206.ts');
const confirmed={id:'c92d1ba4-cddd-4ea1-99ad-89e4c1b0efc3',deleted_at:null};
const allowed=(status='ACTIVE',foreground=true,authenticatedHandler=true,pending=false,message=confirmed)=>
  groupReactionEnabled206(status,foreground,authenticatedHandler,pending,message);

test('v206 active authenticated foreground group permits an existing message reaction',()=>{
  assert.equal(allowed(),true);
});

test('v206 closed/read-only groups retain history but cannot add/remove reactions',()=>{
  for(const status of ['READ_ONLY','CLOSED','EXPIRED','',null,undefined]){
    assert.equal(groupReactionEnabled206(status,true,true,false,confirmed),false,String(status));
  }
  assert.equal(group.includes('!!item.reactions?.length'),true,
    'reaction history must remain visible');
});

test('v206 background and hidden group screens cannot perform emoji writes',()=>{
  assert.equal(allowed('ACTIVE',false),false);
  assert.equal(groupReactionEnabled206('ACTIVE',undefined,true,false,confirmed),false);
});

test('v206 authenticated group sender is required for every reaction action',()=>{
  assert.equal(allowed('ACTIVE',true,false),false);
  assert.equal(allowed('ACTIVE',true,null),false);
  assert.equal(groupReactionEnabled206('ACTIVE',true,undefined,false,confirmed),false);
});

test('v206 pending reaction requests lock all additional reaction taps',()=>{
  assert.equal(allowed('ACTIVE',true,true,true),false);
  assert.equal(allowed('ACTIVE',true,true,'true'),false);
});

test('v206 missing, deleted and optimistic local rows cannot dispatch',()=>{
  for(const message of [
    null,undefined,{id:''},{id:'local-1'},
    {...confirmed,deleted_at:'2026-11-22T20:00:00Z'},
    {...confirmed,id:'x'.repeat(129)},
  ])assert.equal(groupReactionEnabled206('ACTIVE',true,true,false,message),false);
});

test('v206 reaction API callback independently checks status, foreground and real message',()=>{
  const fn=group.slice(group.indexOf('async function reactToMessage('),
    group.indexOf('async function sendMedia('));
  assert.ok(fn.includes("!groupReactionEnabled206(chat.status,isForeground,authenticatedReact206,"));
  assert.ok(fn.includes('groupReactionLocked218(reactionLock128.current,reactionOwner218.current.revision),\n         messagesById.get(messageId)'));
  assert.ok(fn.includes('const success=await onReact(messageId,emoji,quickAdd240)'));
  assert.ok(!fn.includes('setOutbox('),'reactions must not fake a count');
});

test('v206 message chips remain visible but are disabled in read-only/unauthorized chats',()=>{
  const row=group.slice(group.indexOf('renderItem={({ item, index }) => {'),
    group.indexOf('</MessageActionPopover180>'));
  for(const snippet of [
    'const canReactRow206=groupReactionEnabled206(chat.status,isForeground,',
    'disabled={!canReactRow206}',
    'accessibilityState={{selected:reaction.mine,disabled:!canReactRow206}}',
    "accessibilityHint={!writable?'Reactions unavailable in a closed group':undefined}",
    '!canReactRow206&&styles.reactionInactive206',
    'reaction.emoji} {reaction.count}',
  ])assert.ok(row.includes(snippet),snippet);
});

test('v206 the six long-press emoji choices use the same gate',()=>{
  const menu=group.slice(group.indexOf('<MessageActionPopover180'),
    group.indexOf('</MessageActionPopover180>'));
  for(const snippet of [
    'REACTION_EMOJIS.map(emoji =>',
    'disabled={!canReactMenu206}',
    'disabled:!canReactMenu206',
    '!canReactMenu206&&styles.reactionInactive206',
  ])assert.ok(menu.includes(snippet),snippet);
});

test('v206 double tap and left swipe cannot bypass the read-only gate',()=>{
  const rows=group.slice(group.indexOf('renderItem={({ item, index }) => {'),
    group.indexOf('</MessageActionPopover180>'));
  assert.ok(rows.includes('quickHeartAllowed128(item)&&canReactRow206&&'));
  assert.ok(rows.includes('canReactRow206&&'));
  assert.ok(rows.includes('groupQuickHeartAllowed203(item,isSafeGifUrl(item.content))'));
  assert.ok(rows.includes("if(tap199.heart)void reactToMessage(item.id,'❤️',true)"));
  assert.ok(rows.includes("void reactToMessage(item.id,'❤️',true)"));
});

test('v206 reaction permissions stay independent of the visual gate',()=>{
  for(const forbidden of ['/api/v206','fetch(', 'setTimeout(', 'AsyncStorage','SecureStore']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
  assert.ok(group.includes('const authenticatedReact206=!!onReact&&!!activityId&&!!authToken&&!!userId;'));
  assert.ok(!helper.includes('onReact('));
});

test('v206 both authenticated group entry points reject reactions after closure',()=>{
  const app=read('../App.tsx');
  const joined=read('../JoinedChatPanel.tsx');
  const appHandler=app.slice(app.indexOf('async function reactChatMessage('),
    app.indexOf('async function sendForwardText(',app.indexOf('async function reactChatMessage(')));
  const joinedHandler=joined.slice(joined.indexOf('async function react(messageId: string, emoji: string, quickAdd245=false)'),
    joined.indexOf('const verifiedChat118 ='));
  assert.ok(appHandler.includes("chat?.status !== 'ACTIVE'"));
  assert.ok(appHandler.includes('!isForeground'));
  // My Events now applies the stricter reusable v230 authorization gate.
  const joinedGate=joined.slice(joined.indexOf('function joinedWritesVerified230()'),
    joined.indexOf('function revokeHistory223()'));
  assert.ok(joinedHandler.includes('if(!joinedWritesVerified230())return false;'));
  assert.ok(joinedGate.includes('return canWriteJoinedChat230({'));
  assert.ok(joinedGate.includes('status:chat?.status??null,hasError:!!error,loading,isForeground,'));
  assert.ok(joinedGate.includes('verifiedHistoryRevision:verifiedHistoryRevision230.current,'));
  assert.ok(joinedHandler.includes('currentGroupSend202(startedRevision204,currentOwner204.current)'));
  assert.ok(group.includes('Messaging is closed. You can still read the conversation.'));
});

test('v206 the actual Node 22 strip-types runner resolves both reaction helpers',()=>{
  const quick=read('../groupQuickHeart203.ts');
  const importLine="import {quickHeartAllowed128} from './messageGestures128.ts';";
  assert.ok(helper.includes(importLine));
  assert.ok(quick.includes(importLine));
  assert.ok(read('../package.json').includes('node --experimental-strip-types --test'));
  assert.ok(read('../tsconfig.json').includes('"allowImportingTsExtensions": true'));
});

test('v206 helper and entire group screen still parse as TypeScript',()=>{
  for(const [name,body,kind] of [
    ['groupReactionEnabled206.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ]){
    const tree=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(tree.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
