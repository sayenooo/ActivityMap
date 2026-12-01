import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {scopedMediaValue211} from '../scopedMediaComposer211.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../scopedMediaComposer211.ts');
const group=read('../ChatScreen.tsx');
const app=read('../App.tsx');
const joined=read('../JoinedChatPanel.tsx');

test('v211 switching A to B hides a previously typed GIF URL on first render',()=>{
  const previous={scope:'A|user|token',value:'https://media.tenor.com/abc.gif'};
  assert.equal(scopedMediaValue211(previous.scope,previous,''),previous.value);
  assert.equal(scopedMediaValue211('B|user|token',previous,''),'');
  assert.equal(scopedMediaValue211('A|other|token',previous,''),'');
  assert.equal(scopedMediaValue211('A|user|otherToken',previous,''),'');
});

test('v211 sticker and media-tools panels are hidden outside originating group',()=>{
  assert.equal(scopedMediaValue211('B',{scope:'A',value:'stickers'},null),null);
  assert.equal(scopedMediaValue211('B',{scope:'A',value:'gif'},null),null);
  assert.equal(scopedMediaValue211('B',{scope:'A',value:true},false),false);
  assert.equal(scopedMediaValue211('A',{scope:'A',value:'gif'},null),'gif');
});

test('v211 safe null/empty fallback cannot reveal former group secrets',()=>{
  assert.equal(scopedMediaValue211('B',{scope:'A',value:'private link'},''),'');
  assert.equal(scopedMediaValue211('B',{scope:'A',value:null},null),null);
});

test('v211 media panel/GIF/tools use render-scoped values, not post-render cleanup',()=>{
  for(const marker of [
    'const mediaPanel=scopedMediaValue211(photoScope124,mediaPanelState211,null);',
    'setMediaPanelState211({scope:photoScope124,value});',
    'const mediaToolsOpen121=scopedMediaValue211(photoScope124,mediaToolsState211,false);',
    'next(scopedMediaValue211(photoScope124,previous,false)):next,',
    "const gifUrl=scopedMediaValue211(photoScope124,gifDraft211,'');",
    'setGifDraft211({scope:photoScope124,value});',
  ])assert.ok(group.includes(marker),marker);
});

test('v211 double tap within one render starts only one sticker/GIF send',()=>{
  const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
    group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
  const guard='if(mediaInFlight211.current.revision===startedRevision211&&';
  assert.ok(action.includes(guard));
  assert.ok(action.includes('mediaInFlight211.current.active)return;'));
  assert.ok(action.includes('mediaInFlight211.current={revision:startedRevision211,active:true};'));
  assert.equal((action.match(/await onSendMedia\(content\)/g)||[]).length,1);
});

test('v211 read-only, closed, background and disabled chat cannot start media writes',()=>{
  const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
    group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
  assert.ok(action.includes("if(!onSendMedia||mediaBusy||busy||!isForeground||chat.status!=='ACTIVE')return;"));
  assert.ok(group.includes("const mediaScope211=mutationScope207+'|'+chat.status;"));
});

test('v211 late A-B-A success never closes a newer group media panel',()=>{
  const a={scope:'A|user|token|foreground|ACTIVE',revision:0};
  const b=nextGroupSendOwner202(a,'B|user|token|foreground|ACTIVE');
  const newA=nextGroupSendOwner202(b,a.scope);
  assert.equal(currentGroupSend202(a.revision,newA),false);
  const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
    group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
  assert.ok(action.includes('if(!currentGroupSend202(startedRevision211,mediaOwner211.current))return;'));
  assert.ok(action.includes("if(success){\n        setMediaPanel(null);setMediaToolsOpen121(false);setGifUrl('');"));
});

test('v211 failed sends preserve GIF URL, never silently retry or fake success',()=>{
  const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
    group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
  assert.equal((action.match(/await onSendMedia\(content\)/g)||[]).length,1);
  assert.ok(action.includes('If not confirmed, keep the user'));
  assert.ok(action.includes("Alert.alert('Send media'"));
  assert.ok(action.includes('if(currentGroupSend202(startedRevision211,mediaOwner211.current))'));
});

test('v211 late media completion cannot unlock another in-flight group send',()=>{
  const action=group.slice(group.indexOf('async function sendMedia(content: string)'),
    group.indexOf('return <View ref={chatRootRef}',group.indexOf('async function sendMedia(content: string)')));
  assert.ok(action.includes('if(mediaInFlight211.current.revision===startedRevision211)'));
  assert.ok(action.includes('mediaInFlight211.current={revision:startedRevision211,active:false};'));
  assert.ok(action.includes('setMediaBusyRevision211(null);'));
  assert.ok(group.includes('const mediaBusy=mediaBusyRevision211===mediaOwner211.current.revision;'));
  assert.ok(group.includes('useEffect(()=>()=>{mediaOwner211.current={'));
});

test('v211 Explore sender ignores success/error from closed/reopened identical activity',()=>{
  const action=app.slice(app.indexOf('async function sendChatMedia(content: string)'),
    app.indexOf('async function reactChatMessage(',app.indexOf('async function sendChatMedia(content: string)')));
  for(const marker of [
    "if(!selected||!chatOpen||!isForeground||!canWriteCurrentGroup229())return false;",
    'const revision211=chatMediaOwner211.current.revision;',
    'const accountEpoch211=sessionEpoch.current.snapshot();',
    'currentGroupSend202(revision211,chatMediaOwner211.current)',
    'sessionEpoch.current.isCurrent(accountEpoch211)',
    'selectedEventId.current===eventId211',
    'return isCurrent211();',
    'if(isCurrent211())',
  ])assert.ok(action.includes(marker),marker);
  assert.ok(app.includes('chatMediaOwner211.current=nextGroupSendOwner202('));
  assert.ok(app.includes("isForeground?'foreground':'background',chat?.status??'',"),
    'read-only transitions must invalidate Explore media callbacks');
});

test('v211 My Events sender keeps prior session ownership for media errors',()=>{
  const media=joined.slice(joined.indexOf('async function sendMedia(content: string)'),
    joined.indexOf('async function react(',joined.indexOf('async function sendMedia(content: string)')));
  assert.ok(media.includes('currentGroupSend202(startedRevision204,currentOwner204.current)'));
  assert.ok(media.includes("if(currentWindow309()&&currentGroupSend202(startedRevision204,currentOwner204.current)&&"));
});

test('v211 helper has no networking, tracking, persistence or source leaks',()=>{
  for(const forbidden of ['fetch(','api(','AsyncStorage','SecureStore','setInterval('])
    assert.ok(!helper.includes(forbidden),forbidden);
  assert.ok(!group.includes('setTimeout(()=>sendMedia('));
});

test('v211 original sources and helper parse as valid TypeScript/TSX',()=>{
  for(const [filename,source,kind] of [
    ['scopedMediaComposer211.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
    ['App.tsx',app,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(filename,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],filename);
  }
});
