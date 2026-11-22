import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const scope=(activity,user,token)=>[activity??'',user??'',token??''].join('|');

test('v209 activity switch makes cached organizer settings invisible on first render',()=>{
  const a={scope:scope('A','member','token'),revision:0};
  const b=nextGroupSendOwner202(a,scope('B','member','token'));
  const loadedRevision=0;
  assert.equal(loadedRevision===a.revision,true);
  assert.equal(loadedRevision===b.revision,false);
});

test('v209 A -> B -> A never resurrects cached organizer privileges',()=>{
  const a={scope:scope('A','member','token'),revision:0};
  const b=nextGroupSendOwner202(a,scope('B','member','token'));
  const again=nextGroupSendOwner202(b,a.scope);
  assert.equal(again.scope,a.scope);
  assert.equal(again.revision,2);
  assert.equal(currentGroupSend202(a.revision,again),false);
  assert.equal(a.revision===again.revision,false);
});

test('v209 changing account or auth token invalidates settings even in same activity',()=>{
  const old={scope:scope('event','one','token1'),revision:4};
  for(const changed of [scope('event','two','token1'),scope('event','one','token2')]){
    const newer=nextGroupSendOwner202(old,changed);
    assert.equal(newer.revision,5);
    assert.equal(currentGroupSend202(old.revision,newer),false);
  }
});

test('v209 unchanged activity account and token reuse loaded settings',()=>{
  const owner={scope:scope('event','member','token'),revision:7};
  assert.strictEqual(nextGroupSendOwner202(owner,owner.scope),owner);
  assert.equal(currentGroupSend202(owner.revision,owner),true);
});

test('v209 group settings are render-scoped before any useEffect runs',()=>{
  const start=group.indexOf('const settingsScope209=');
  const end=group.indexOf('const [groupBusy,setGroupBusy]',start);
  const setup=group.slice(start,end);
  for(const part of [
    "const settingsScope209=[activityId??'',userId??'',authToken??''].join('|');",
    'settingsOwner209.current=nextGroupSendOwner202(settingsOwner209.current,settingsScope209);',
    'const [settingsLoadedRevision209,setSettingsLoadedRevision209]=useState(-1);',
    'const settingsCurrent209=settingsLoadedRevision209===settingsOwner209.current.revision&&',
    'const groupSettings=settingsCurrent209?groupSettingsValue209:null;',
    'const settingsOpen=settingsCurrent209&&settingsOpenValue209;',
    'const editingSettings=settingsCurrent209?editingSettingsValue209:null;',
  ])assert.ok(setup.includes(part),part);
});

test('v209 stale group settings fetch cannot update current user privileges',()=>{
  const start=group.indexOf('async function fetchSettings()');
  const end=group.indexOf('void fetchSettings();',start);
  const fetch=group.slice(start,end);
  assert.ok(fetch.includes('const value=await api<GroupSettings>'));
  assert.ok(fetch.includes('if(active&&currentGroupSend202(startedRevision209,settingsOwner209.current)&&'));
  assert.ok(fetch.includes('canApplySettingsRead210(settingsIO210.current,requestOwner210,requestSerial210)){'));
  assert.ok(fetch.includes('setGroupSettings(value);'));
  assert.ok(fetch.includes('setSettingsLoadedRevision209(startedRevision209);'));
  assert.ok(fetch.indexOf('if(active&&currentGroupSend202')<fetch.indexOf('setGroupSettings(value);'));
});

test('v209 periodic fetch remains scoped and group/account changes refetch',()=>{
  const setup=group.slice(group.indexOf('setGroupSettings(null);setEditingSettings(null);'),
    group.indexOf('async function updateGroupSettings()'));
  assert.ok(setup.includes('const startedRevision209=settingsOwner209.current.revision;'));
  assert.ok(setup.includes('const timer=setInterval(()=>{void fetchSettings()},15000);'));
  assert.ok(setup.includes('return()=>{active=false;clearInterval(timer);};'));
  assert.ok(setup.includes('},[activityId,userId,authToken,isForeground]);'));
  assert.ok(setup.includes('if(!activityId||!authToken||!userId||!isForeground)return;'));
});

test('v209 media permissions and pinned metadata consume only scoped groupSettings',()=>{
  for(const marker of [
    'allowPhotos:groupSettings?.allow_photos===true',
    'allowVideos:groupSettings?.allow_videos===true',
    '!groupSettings?.can_manage',
    'groupSettings?.pinned_message_id',
    "review_media:editingSettings.review_media",
  ])assert.ok(group.includes(marker),marker);
  assert.ok(group.includes('const settingsCurrent209=settingsLoadedRevision209===settingsOwner209.current.revision&&'));
  assert.ok(group.includes('settingsLoadedIO210===settingsIO210.current;'));
});

test('v209 settings update remains separately protected against old async requests',()=>{
  const start=group.indexOf('async function updateGroupSettings()');
  const end=group.indexOf('async function changePin(',start);
  const update=group.slice(start,end);
  assert.ok(update.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(update.includes('if(!currentGroupSend202(revision208,mutationOwner207.current))return;'));
  assert.ok(update.includes('setGroupSettings(updated);setEditingSettings(updated);setSettingsOpen(false);'));
});

test('v209 source remains parseable TSX and owner helper valid TS',()=>{
  for(const [name,source,kind] of [
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
    ['groupSendOwner202.ts',read('../groupSendOwner202.ts'),ts.ScriptKind.TS],
  ]){
    const syntax=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(syntax.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
