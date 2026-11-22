import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {chatBubbleGrouping134} from '../chatBubbleGrouping134.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=read('../chatBubbleGrouping134.ts');
const direct=read('../DirectChatPanel.tsx');
const group=read('../ChatScreen.tsx');
const start=Date.parse('2026-11-21T10:00:00Z');
const message=(id,minute,sender_id='self',rest={})=>({
 id,sender_id,content:'Message '+id,sent_at:new Date(start+minute*60000).toISOString(),...rest,
});
const compact=rows=>chatBubbleGrouping134(rows).map(({joinedBefore,joinedAfter})=>
 [joinedBefore,joinedAfter]);

test('v134 empty history has no visual connections',()=>{
 assert.deepEqual(chatBubbleGrouping134([]),[]);
});
test('v134 single message remains a standalone bubble',()=>{
 assert.deepEqual(compact([message('a',0)]),[[false,false]]);
});
test('v134 same sender inside 5 minutes produces a two-bubble chain',()=>{
 assert.deepEqual(compact([message('a',0),message('b',4)]),
  [[false,true],[true,false]]);
});
test('v134 three messages preserve distinct first, middle and last positions',()=>{
 assert.deepEqual(compact([message('a',0),message('b',2),message('c',4)]),
  [[false,true],[true,true],[true,false]]);
});
test('v134 exact 5-minute limit remains eligible',()=>{
 assert.deepEqual(compact([message('a',0),message('b',5)]),
  [[false,true],[true,false]]);
});
test('v134 a longer pause starts a fresh visual group',()=>{
 assert.deepEqual(compact([message('a',0),message('b',6)]),
  [[false,false],[false,false]]);
});
test('v134 different senders never share a bubble chain',()=>{
 assert.deepEqual(compact([message('a',0,'one'),message('b',1,'two')]),
  [[false,false],[false,false]]);
});
test('v134 alternating participants only join consecutive matching senders',()=>{
 assert.deepEqual(compact([message('a',0,'x'),message('b',1,'y'),
  message('c',2,'y'),message('d',3,'x')]),
 [[false,false],[false,true],[true,false],[false,false]]);
});
test('v134 a device-local midnight boundary always breaks grouping',()=>{
 const old=new Date(2026,10,21,23,59).toISOString();
 const newer=new Date(2026,10,22,0,1).toISOString();
 assert.deepEqual(compact([{...message('a',0),sent_at:old},
   {...message('b',2),sent_at:newer}]),[[false,false],[false,false]]);
});
test('v134 chronological reversal is not treated as a continuous run',()=>{
 assert.deepEqual(compact([message('a',4),message('b',2)]),
  [[false,false],[false,false]]);
});
test('v134 matching timestamps can connect in existing server order',()=>{
 assert.deepEqual(compact([message('a',0),message('b',0)]),
  [[false,true],[true,false]]);
});
test('v134 corrupted timestamps never create an imaginary adjacent group',()=>{
 for(const timestamp of ['','invalid','2026-99-99T24:00Z']){
  assert.deepEqual(compact([message('a',0),
   {...message('b',2),sent_at:timestamp}]),[[false,false],[false,false]]);
 }
});
test('v134 deleted messages visually separate neighbors without hiding tombstones',()=>{
 const rows=[message('a',0),message('b',1,'self',{deleted_at:'2026-11-21T10:00:00Z'}),message('c',2)];
 assert.deepEqual(compact(rows),[[false,false],[false,false],[false,false]]);
 assert.equal(rows.length,3);
});
test('v134 edited messages do not silently blend into a previous bubble',()=>{
 const rows=[message('a',0),message('b',1,'self',{edited_at:'2026-11-21T10:01:00Z'})];
 assert.deepEqual(compact(rows),[[false,false],[false,false]]);
});
test('v134 replies remain visually separate so quote context is readable',()=>{
 const rows=[message('a',0),message('b',1,'self',{reply_to_id:'server-1'})];
 assert.deepEqual(compact(rows),[[false,false],[false,false]]);
});
test('v134 reactions on either bubble break visual continuity',()=>{
 const reaction={emoji:'❤️',count:1,mine:true};
 for(const position of [0,1]){
  const rows=[message('a',0),message('b',1)];
  rows[position]={...rows[position],reactions:[reaction]};
  assert.deepEqual(compact(rows),[[false,false],[false,false]]);
 }
});
test('v134 group photo/video messages never visually swallow a neighboring message',()=>{
 for(const kind of ['photo','video']){
  const rows=[message('a',0),message('b',1,'self',
   {media:{kind,status:'visible'}}),message('c',2)];
  assert.deepEqual(compact(rows),[[false,false],[false,false],[false,false]]);
 }
});
test('v134 optimistic messages are separate even if they share a server-like sender',()=>{
 const rows=[message('a',0),message('local-1',1),message('c',2)];
 assert.deepEqual(compact(rows),[[false,false],[false,false],[false,false]]);
});
test('v134 group outbox delivery flags never blend with confirmed messages',()=>{
 for(const delivery of ['sending','sent','failed']){
  const rows=[message('a',0),message('b',1,'self',{delivery})];
  assert.deepEqual(compact(rows),[[false,false],[false,false]]);
 }
});
test('v134 malformed identifiers and sender values never imply grouping',()=>{
 const rows=[message('a',0,'self'),message('b',1,'')];
 assert.deepEqual(compact(rows),[[false,false],[false,false]]);
});
test('v134 malformed collections and oversized history degrade to separate bubbles',()=>{
 assert.deepEqual(chatBubbleGrouping134(null),[]);
 assert.deepEqual(chatBubbleGrouping134({}),[]);
 assert.deepEqual(chatBubbleGrouping134(Array.from({length:501},(_,i)=>message(String(i),i))),[]);
});
test('v134 100 messages from one sender preserve all unique rows and positions',()=>{
 const rows=Array.from({length:100},(_,i)=>message(String(i),i));
 const result=chatBubbleGrouping134(rows);
 assert.equal(result.length,100);
 assert.deepEqual(result[0],{joinedBefore:false,joinedAfter:true});
 assert.deepEqual(result[49],{joinedBefore:true,joinedAfter:true});
 assert.deepEqual(result[99],{joinedBefore:true,joinedAfter:false});
 assert.deepEqual(rows.map(x=>x.id),Array.from({length:100},(_,i)=>String(i)));
});
test('v134 helper does not modify messages or their nested reactions',()=>{
 const rows=[message('a',0),message('b',1,'self',{reactions:[]})];
 const snapshot=JSON.stringify(rows);
 chatBubbleGrouping134(rows);
 assert.equal(JSON.stringify(rows),snapshot);
});
test('v134 grouping is deterministic and does not depend on current wall-clock time',()=>{
 const rows=[message('a',0),message('b',2),message('c',5)];
 assert.deepEqual(chatBubbleGrouping134(rows),chatBubbleGrouping134(rows));
});
test('v134 direct chat uses memoized server messages, not optimistic text',()=>{
 assert.ok(direct.includes('const bubblePositions134=useMemo(()=>chatBubbleGrouping134(messages),[messages])'));
 assert.ok(direct.includes('renderItem={renderDirectMessage161}'));
 assert.ok(direct.includes('const bubblePosition134=bubblePositions134[index]'));
 assert.ok(direct.includes('optimisticVisible131.map(message=>'));
 assert.ok(!direct.includes('chatBubbleGrouping134(pendingDirect131)'));
});
test('v134 private bubbles have compact rhythm while retaining separate 44pt targets',()=>{
 assert.ok(direct.includes('bubbleFollowing134:{marginTop:-5}'));
 assert.ok(direct.includes("listContent:{paddingHorizontal:12,paddingVertical:14,gap:8"));
 assert.ok(direct.includes("bubble:{maxWidth:'86%',minHeight:44"));
 for(const value of ['mineTopJoined134','theirsTopJoined134',
  'mineTailHidden134','theirsTailHidden134'])
  assert.ok(direct.includes('styles.'+value),value);
});
test('v134 group screen only uses currently visible, authorized message rows',()=>{
 assert.ok(group.includes('chatBubbleGrouping134(visibleMessages),[visibleMessages]'));
 assert.ok(group.includes('data={visibleMessages}'));
 assert.ok(group.includes('const bubblePosition134=bubblePositions134[index]'));
 assert.ok(group.includes('keyExtractor={item => item.id}'));
});
test('v134 grouped sender header stays clickable only at genuine first message',()=>{
 assert.ok(group.includes('!mine && !bubblePosition134?.joinedBefore && !albumJoinedBefore188 && (onLoadMembers'));
 assert.ok(group.includes('View member profile:'));
 assert.ok(group.includes('void openMembers(item.sender_id, true)'));
 assert.ok(group.includes('getSenderName(item)'));
});
test('v134 group bubbles keep their exact independent Reply, reaction, media and action handlers',()=>{
 assert.ok(group.includes('onPress={event=>{event.stopPropagation();jumpToReply127(item.id);}'));
 assert.ok(group.includes('onPress={() => void reactToMessage(item.id, reaction.emoji)}'));
 assert.ok(group.includes('setActionMessage(item)'));
 assert.ok(group.includes('openPhoto124(item.id)'));
 assert.ok(group.includes('onLongPress={event => {'));
});
test('v134 groups do not alter DM edit, send, selection, timestamps or read receipts',()=>{
 assert.ok(direct.includes('onPress={()=>beginDirectEdit(selectedMessage)}'));
 assert.ok(direct.includes('action.reply(message)'));
 assert.ok(direct.includes("mine&&read?' · ✓✓ Read'"));
 assert.ok(direct.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(direct.includes('onLongPress={event=>{'));
 assert.ok(direct.includes('message.reactions.map(reaction=>'));
});
test('v180 bubble grouping retains rounded corners within the night palette',()=>{
 for(const value of ['ownTopJoined134','otherTopJoined134',
  'ownTailHidden134','otherTailHidden134','messageFollowing134'])
  assert.ok(group.includes('styles.'+value),value);
 assert.ok(group.includes("ownBubble:{backgroundColor:'#625179'"));
 assert.ok(direct.includes("backgroundColor:'#625179',borderBottomRightRadius:6"));
});
test('v134 contains no network access, authorization shortcuts or automatic messages',()=>{
 for(const forbidden of ['fetch(', 'api(', 'setMessages(', 'setDraft(', 'onSend(',
   'AsyncStorage', 'SecureStore', 'axios', 'setInterval(', 'setTimeout('])
    assert.ok(!source.includes(forbidden),forbidden);
});
test('v134 helper and both UI screens parse as valid TypeScript/TSX',()=>{
 for(const [name,text,kind] of [
  ['chatBubbleGrouping134.ts',source,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
