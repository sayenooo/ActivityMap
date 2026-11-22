import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {showGroupBubbleFooter198} from '../groupBubbleFooter198.ts';
import {chatBubbleGrouping134} from '../chatBubbleGrouping134.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const helper=read('../groupBubbleFooter198.ts');
const screen=read('../ChatScreen.tsx');
const fixture=(id,t,rest={})=>({
  id,sender_id:'person',sent_at:new Date(Date.UTC(2026,10,22,10,t)).toISOString(),...rest,
});

test('v198 first and middle chained messages hide only redundant visible times',()=>{
  const rows=[fixture('one',0),fixture('two',1),fixture('three',2)];
  const groups=chatBubbleGrouping134(rows);
  assert.deepEqual(groups.map((group,i)=>showGroupBubbleFooter198(group,rows[i])),
    [false,false,true]);
});

test('v198 other senders and conversations with long gaps retain timestamps',()=>{
  const rows=[fixture('one',0),fixture('other',1,{sender_id:'other'}),fixture('three',9)];
  const groups=chatBubbleGrouping134(rows);
  assert.deepEqual(groups.map((group,i)=>showGroupBubbleFooter198(group,rows[i])),
    [true,true,true]);
});

test('v198 explicit status or special message never loses its footer',()=>{
  const position={joinedBefore:true,joinedAfter:true};
  for(const extras of [
    {delivery:'sending'},{delivery:'sent'},{delivery:'failed'},
    {edited_at:'2026-11-22T10:00:00Z'},
    {deleted_at:'2026-11-22T10:00:00Z'},
    {reply_to_id:'id'},{media:{kind:'photo'}},{reactions:[{emoji:'❤️'}]},
  ])assert.equal(showGroupBubbleFooter198(position,extras),true,JSON.stringify(extras));
});

test('v198 malformed or incomplete grouping retains the metadata instead of hiding it',()=>{
  assert.equal(showGroupBubbleFooter198(undefined,{}),true);
  assert.equal(showGroupBubbleFooter198({joinedBefore:false,joinedAfter:false},{}),true);
  assert.equal(showGroupBubbleFooter198({joinedBefore:false,joinedAfter:true},{}),false);
  assert.equal(showGroupBubbleFooter198({joinedBefore:false,joinedAfter:true},null),true);
});

test('v198 group screen preserves time for assistive tech and individual actions',()=>{
  for(const expected of [
    "import {showGroupBubbleFooter198} from './groupBubbleFooter198';",
    'const showFooter198=showGroupBubbleFooter198(bubblePosition134,item);',
    'accessibilityHint={`Message time: ${displayMessageTime(item.sent_at)}`}',
    '{showFooter198 && <View style={styles.bubbleFooter}>',
    'onLongPress={event => {',
    'onPress={() => void reactToMessage(item.id, reaction.emoji)}',
    'onPress={sendSelectedReply}',
  ])assert.ok(screen.includes(expected),expected);
});

test('v198 helper is side-effect-free and TS/TSX syntax remains valid',()=>{
  assert.ok(!helper.includes('fetch('));
  assert.ok(!helper.includes('setTimeout('));
  for(const [name,source,kind] of [
    ['groupBubbleFooter198.ts',helper,ts.ScriptKind.TS],
    ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>
      ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
