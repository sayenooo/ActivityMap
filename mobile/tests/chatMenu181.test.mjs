import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {pinnedMessagePreview121} from '../chatChrome121.ts';
import {messagePopoverPosition180} from '../messagePopoverPosition180.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const group=read('../ChatScreen.tsx');
const dm=read('../DirectChatPanel.tsx');
const overlay=read('../MessageActionPopover180.tsx');
const gm=group.slice(group.indexOf('<MessageActionPopover180'),group.indexOf('</MessageActionPopover180>'));
const pm=dm.slice(dm.indexOf('<MessageActionPopover180'),dm.indexOf('</MessageActionPopover180>'));

test('v181 all eligible actions appear on the first long press, without More disclosure',()=>{
  assert.ok(gm.includes('<View style={styles.actionExtraGrid129}>'));
  assert.ok(pm.includes('<View style={styles.actionExtras129}>'));
  for(const source of [gm,pm]){
    assert.ok(source.includes('Reply'));
    assert.ok(source.includes('Copy'));
    assert.ok(source.includes('Forward'));
    assert.ok(source.includes('Edit'));
    assert.ok(source.includes('Save'));
    assert.ok(source.includes('Delete'));
    assert.ok(!source.includes('More options'));
  }
  assert.ok(!group.includes('setMoreGroupActions129'));
  assert.ok(!dm.includes('setMorePrivateActions129'));
});

test('v181 group media authorization checks selected message, never stale FlatList row',()=>{
  assert.ok(!/(?:^|[^A-Za-z])mine(?:[^A-Za-z]|$)/.test(gm));
  assert.ok(!/(?:^|[^A-Za-z])item(?:[^A-Za-z]|$)/.test(gm));
  assert.ok(gm.includes('actionMessage.sender_id===userId||groupSettings?.can_manage'));
  assert.ok(gm.includes("actionMessage.media.status==='pending'&&groupSettings?.can_manage"));
  assert.ok(gm.includes("groupSettings?.can_manage&&!actionMessage.deleted_at"));
  assert.ok(gm.includes("onPress={()=>confirmGroupDelete(actionMessage)}"));
  assert.ok(group.includes("Alert.alert('Delete message?'"));
});

test('v181 group and private previews redact pending, deleted and removed media URLs',()=>{
  for(const component of [gm,pm])assert.ok(component.includes('pinnedMessagePreview121('));
  assert.equal(pinnedMessagePreview121({
    content:'https://private.example/secret-token',media:{kind:'photo',status:'pending'}
  }),'Attachment awaiting review');
  assert.equal(pinnedMessagePreview121({
    content:'https://private.example/secret-token',media:{kind:'video',status:'visible'}
  }),'Video attachment');
  assert.equal(pinnedMessagePreview121({
    content:'secret',deleted_at:'2026-11-22T10:00:00Z'
  }),'Message unavailable');
  assert.equal(pinnedMessagePreview121({content:'Hello  world'}),'Hello world');
});

test('v181 modal measures visible content and actual screen before revealing actions',()=>{
  assert.ok(overlay.includes('setViewport181('));
  assert.ok(overlay.includes('measuredHeight===null&&styles.measuring181'));
  assert.ok(overlay.includes('measuring181:{opacity:0}'));
  assert.ok(overlay.includes("onAccessibilityEscape={onClose}"));
  assert.ok(overlay.includes('onDismiss={onDismiss}'));
  assert.ok(overlay.includes('pointerEvents={measuredHeight===null?'));
  for(const [w,h] of [[320,568],[375,667],[390,844],[667,320]]){
    const p=messagePopoverPosition180({x:w-8,y:h-12},w,h,420);
    assert.ok(p.left>=12&&p.left+p.width<=w-12);
    assert.ok(p.top>=48);
    assert.ok(p.maxHeight<=h);
  }
});

test('v181 iOS edit composer receives focus once the popup is dismissed',()=>{
  for(const source of [group,dm]){
    assert.ok(source.includes('const editComposerRef181=useRef<React.ComponentRef<typeof TextInput>>(null);'));
    assert.ok(source.includes('onDismiss={()=>{'));
    assert.ok(source.includes("if(target==='edit')editComposerRef181.current?.focus();"));
    assert.ok(source.includes('ref={editComposerRef181}'));
    assert.ok(source.includes('setEditingText(original286.content)'));
  }
  assert.ok(group.includes('onPress={()=>void saveGroupEdit()}'));
  assert.ok(dm.includes('onPress={()=>void editOwnMessage()}'));
  assert.ok(group.includes('value={composerValue243}'));
  assert.ok(dm.includes('value={composerValue131}'));
});

test('v181 shared popover still creates no network, storage, or auth side effects',()=>{
  for(const x of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage', 'Authorization','setInterval(']){
    assert.ok(!overlay.includes(x),x);
  }
  for(const [name,body] of [
    ['ChatScreen.tsx',group],['DirectChatPanel.tsx',dm],
    ['MessageActionPopover180.tsx',overlay]
  ]){
    const parsed=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
