import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const screen=read('../ChatScreen.tsx');
const between=(start,end)=>screen.slice(screen.indexOf(start),screen.indexOf(end,screen.indexOf(start)));
const pin=between('async function changePin(messageId:string|null)','async function changeAdmin107(');
const settings=between('async function updateGroupSettings()','async function changePin(');
const moderation=between("async function moderateMedia(messageId:string,action:'approve'|'remove')",'const pinnedMessage=');
const save=between('async function saveGroupText(message:ChatMessage)','const editScope216=');
const copy=between('async function copyGroupMessage(message:ChatMessage)','function beginGroupEdit(');
const video=between('async function openGroupVideo(messageId:string)',"async function moderateMedia(");

test('v208 A -> B -> A menu operations can never accept an old result',()=>{
  const a={scope:'A|member|foreground',revision:5};
  const b=nextGroupSendOwner202(a,'B|member|foreground');
  const again=nextGroupSendOwner202(b,a.scope);
  assert.equal(currentGroupSend202(a.revision,again),false);
  assert.equal(currentGroupSend202(again.revision,again),true);
});

test('v208 settings PUT checks current session before state changes',()=>{
  assert.ok(settings.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(settings.includes('if(!currentGroupSend202(revision208,mutationOwner207.current))return;'));
  assert.ok(settings.indexOf('if(!currentGroupSend202')<settings.indexOf('setGroupSettings(updated);'));
  assert.ok(settings.includes('if(currentGroupSend202(revision208,mutationOwner207.current))'));
  assert.ok(settings.includes('setGroupBusy(false);'));
});

test('v208 pin response cannot update another group or dismiss new message menu',()=>{
  assert.ok(pin.includes('const selectedMenuId208=actionMessage?.id;'));
  assert.ok(pin.includes('if(!currentGroupSend202(revision208,mutationOwner207.current))return;'));
  assert.ok(pin.indexOf('if(!currentGroupSend202')<pin.indexOf('setGroupSettings(previous=>'));
  assert.ok(pin.includes('setActionMessage(current=>current?.id===selectedMenuId208?null:current);'));
  assert.ok(!pin.includes('setActionMessage(null);'));
});

test('v208 pin, settings and moderation reset busy on group/foreground change',()=>{
  assert.ok(screen.includes('useEffect(()=>{setGroupBusy(false);},[activityId,userId,authToken,isForeground]);'));
  for(const action of [pin,settings,moderation]){
    assert.ok(action.includes('if(currentGroupSend202(revision208,mutationOwner207.current))'),action.slice(0,70));
    assert.ok(action.includes('setGroupBusy(false);'));
    assert.ok(action.includes('!isForeground'));
  }
});

test('v208 media moderation only dismisses matching original message on success',()=>{
  assert.ok(moderation.includes('canModerateGroupMedia208(messages.find(row=>row.id===messageId)'));
  assert.ok(moderation.includes('if(!currentGroupSend202(revision208,mutationOwner207.current))return;'));
  assert.ok(moderation.includes('setActionMessage(current=>current?.id===messageId?null:current);'));
  assert.ok(!moderation.includes('setActionMessage(null);'));
});

test('v208 native Remove confirmation refuses old-chat press before dispatch',()=>{
  const fn=moderation.slice(moderation.indexOf('function confirmRemoveMedia208('));
  assert.ok(fn.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(fn.indexOf('if(!currentGroupSend202(revision208,mutationOwner207.current))return;')<
    fn.indexOf("void moderateMedia(messageId,'remove');"));
  assert.ok(screen.includes('onPress={()=>confirmRemoveMedia208(actionMessage.id)}'));
});

test('v208/v285 saving a group message cannot close menu or show popup in new chat',()=>{
  assert.ok(save.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(save.includes('if(!currentGroupSend202(revision208,mutationOwner207.current)||'));
  assert.ok(save.includes('committedMenu285.current.ticket!==ticket285'));
  assert.ok(save.includes('setActionMessage(current=>current?.id===message.id?null:current);'));
  assert.ok(save.includes("Alert.alert(result.already_saved?'Already saved':'Saved'"));
  assert.ok(save.includes('if(currentGroupSend202(revision208,mutationOwner207.current))'));
  assert.ok(!save.includes('setActionMessage(null);'));
});

test('v208 old Save request does not leave next group spinner stuck',()=>{
  assert.ok(screen.includes('const savingMessageId=groupSaveState215?.revision===mutationOwner207.current.revision'));
  assert.ok(save.includes('if(currentGroupSend202(revision208,mutationOwner207.current))'));
  assert.ok(save.includes('setGroupSaveState215(null);'));
});

test('v208/v285 copied message only closes its own action menu in the current chat',()=>{
  assert.ok(copy.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(copy.includes('setActionMessage(current=>current?.id===message.id?null:current);'));
  assert.ok(copy.includes('if(currentGroupSend202(revision208,mutationOwner207.current)&&'));
  assert.ok(copy.includes('committedMenu285.current.ticket===ticket285'));
  assert.ok(!copy.includes('setActionMessage(null);'));
});

test('v208 old video access token cannot launch browser after group navigation',()=>{
  assert.ok(video.includes('const revision208=mutationOwner207.current.revision;'));
  assert.ok(video.includes('if(!currentGroupSend202(revision208,mutationOwner207.current))return;'));
  assert.ok(video.indexOf('if(!currentGroupSend202')<video.indexOf('await Linking.openURL(result.url);'));
  assert.ok(video.includes("result.url.startsWith('https://')"));
});

test('v208 background, unmount, and scope switching invalidate all late menu callbacks',()=>{
  assert.ok(screen.includes("const mutationScope207=photoScope124+'|'+(isForeground?'foreground':'background');"));
  assert.ok(screen.includes('useEffect(()=>()=>{mutationOwner207.current={'));
  assert.ok(screen.includes('revision:mutationOwner207.current.revision+1,'));
  for(const action of [pin,settings,moderation,save,copy,video])
    assert.ok(action.includes('mutationOwner207.current'));
});

test('v208 updated group menu and helper parse as TypeScript',()=>{
  const helper=read('../groupMediaPermissions208.ts');
  for(const [name,body,kind] of [
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
    ['groupMediaPermissions208.ts',helper,ts.ScriptKind.TS],
  ]){
    const parsed=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
