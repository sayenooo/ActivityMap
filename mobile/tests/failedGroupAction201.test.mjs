import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {failedGroupAction201,failedGroupActionLabel201} from '../failedGroupAction201.ts';
import {canRestoreFailedDraft272} from '../failedDraftRestore272.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../failedGroupAction201.ts');
const group=read('../ChatScreen.tsx');

test('v201 truly empty composer safely offers to restore a failed send',()=>{
  for(const draft of ['', '   ', '\t\n'])
    assert.equal(failedGroupAction201(draft),'restore');
  assert.equal(failedGroupActionLabel201(''),'Restore unsent message');
  assert.equal(failedGroupAction201('',false),'copy');
  assert.equal(failedGroupActionLabel201('',false),'Copy unsent message');
});

test('v201 a newer current draft offers Copy rather than overwriting',()=>{
  for(const draft of ['new text',' second draft ', '\n hi','0']){
    assert.equal(failedGroupAction201(draft),'copy');
    assert.equal(failedGroupActionLabel201(draft),'Copy unsent message');
  }
});

test('v201 malformed draft never results in a hidden erase or network call',()=>{
  for(const draft of [null,undefined,0,1,false,[],{}]){
    assert.equal(failedGroupAction201(draft),'restore');
  }
  for(const forbidden of ['onSend(', 'api(', 'fetch(', 'setOutbox(', 'setReplyTo(', 'AsyncStorage']){
    assert.ok(!helper.includes(forbidden),forbidden);
  }
});

test('v201 failed bubble provides both accessible recover and copy paths',()=>{
  for(const fragment of [
    "import {failedGroupAction201} from './failedGroupAction201';",
    "accessibilityLabel={failedAction272==='copy'",
    "const failedAction272=failedGroupAction201(recoverDraft243,failedReplyReady238)==='restore'&&",
    "failedGroupAction201(currentRecoverDraft243,currentReplyReady238)==='restore'",
    'canRestoreFailedDraft272({',
    'onDraftChange(item.content)',
    'setReplyTo(currentTarget238)',
    'setOutbox(previous => previous.filter(message => message.id !== item.id))',
    'replyComposerRef183.current?.focus()',
    'Clipboard.setStringAsync(item.content,{android:{isSensitive:true}})',
    "'Your current draft is unchanged. Check the chat before sending again.'",
  ])assert.ok(group.includes(fragment),fragment);
});

test('v201 cannot silently retry ambiguous failed POST or remove copyable row',()=>{
  const block=group.slice(group.indexOf("{'delivery' in item && item.delivery === 'failed' && <Pressable"),
    group.indexOf('          {!!item.reactions?.length && <View'));
  assert.ok(block.length>500);
  assert.ok(!block.includes('onSend('));
  assert.ok(!block.includes('setTimeout('));
  const copy=block.slice(block.indexOf('} else {'));
  assert.ok(copy.includes('Clipboard.setStringAsync'));
  assert.ok(!copy.includes('setOutbox('));
  assert.ok(!copy.includes("onDraftChange("));
  assert.ok(group.includes('Not confirmed. Check the chat before sending again.'));
});

test('v201 group chat and pure helper still parse correctly as TypeScript',()=>{
  for(const [name,source,kind] of [
    ['failedGroupAction201.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ]){
    const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(ast.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
