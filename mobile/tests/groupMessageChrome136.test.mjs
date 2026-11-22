import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupMessageChrome136} from '../groupMessageChrome136.ts';
import {replyJump127} from '../replyNavigation127.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupMessageChrome136.ts');
const group=read('../ChatScreen.tsx');
const row=(id,sent_at,extra={})=>({id,sender_id:'user',content:'Hello',sent_at,...extra});
const local=(year,month,day,hour=12,minute=0)=>
  new Date(year,month-1,day,hour,minute).toISOString();
const expectedDay=stamp=>new Intl.DateTimeFormat('en-GB',{
  weekday:'short',day:'numeric',month:'short',year:'numeric',
}).format(new Date(stamp));

test('v136 empty group chat creates no display chrome',()=>{
 assert.deepEqual(groupMessageChrome136([]),[]);
});
test('v136 one message gets exactly the existing en-GB date label',()=>{
 const stamp=local(2026,11,21,12);
 const [chrome]=groupMessageChrome136([row('a',stamp)]);
 assert.equal(chrome.day,expectedDay(stamp));
 assert.equal(chrome.previousDay,'');
 assert.equal(chrome.replyPlan,null);
});
test('v136 repeated messages same local day have the same displayed label',()=>{
 const a=local(2026,11,21,8),b=local(2026,11,21,23);
 const chrome=groupMessageChrome136([row('a',a),row('b',b)]);
 assert.equal(chrome[0].day,chrome[1].day);
 assert.equal(chrome[1].previousDay,chrome[0].day);
});
test('v136 group day separator is visible only on first message of the day',()=>{
 const stamps=[local(2026,11,21,9),local(2026,11,21,13),
  local(2026,11,22,9),local(2026,11,22,16)];
 const chrome=groupMessageChrome136(stamps.map((stamp,i)=>row(String(i),stamp)));
 assert.deepEqual(chrome.map(x=>x.day!==x.previousDay),[true,false,true,false]);
});
test('v136 device-local midnight changes the day separator even two minutes apart',()=>{
 const a=local(2026,11,21,23,59),b=local(2026,11,22,0,1);
 const chrome=groupMessageChrome136([row('a',a),row('b',b)]);
 assert.notEqual(chrome[0].day,chrome[1].day);
 assert.equal(chrome[1].previousDay,chrome[0].day);
});
test('v136 year change and leap day use the same real calendar formatting',()=>{
 const stamps=[local(2024,2,28),local(2024,2,29),local(2024,3,1),
  local(2026,12,31),local(2027,1,1)];
 const result=groupMessageChrome136(stamps.map((s,i)=>row(String(i),s)));
 assert.deepEqual(result.map(x=>x.day),stamps.map(expectedDay));
});
test('v136 malformed timestamps retain the old empty date label',()=>{
 for(const invalid of ['','garbage','2026-99-99T24:00:00Z']){
  assert.equal(groupMessageChrome136([row('a',invalid)])[0].day,'');
 }
});
test('v136 bad timestamp between valid dates retains correct previous-day tracking',()=>{
 const before=local(2026,11,21),after=local(2026,11,22);
 const result=groupMessageChrome136([row('a',before),row('b','nope'),row('c',after)]);
 assert.equal(result[1].previousDay,expectedDay(before));
 assert.equal(result[1].day,'');
 assert.equal(result[2].previousDay,'');
 assert.equal(result[2].day,expectedDay(after));
});
test('v136 group labels do not become Today/Yesterday or depend on current time',()=>{
 const s=local(2025,5,16);
 const [chrome]=groupMessageChrome136([row('a',s)]);
 assert.equal(chrome.day,expectedDay(s));
 assert.ok(!/Today|Yesterday/.test(chrome.day));
});
test('v136 reply previews navigate only to a loaded same-group message',()=>{
 const rows=[row('original',local(2026,11,21)),row('reply',local(2026,11,21),
  {reply_to_id:'original'})];
 const chrome=groupMessageChrome136(rows);
 assert.equal(chrome[0].replyPlan,null);
 assert.deepEqual(chrome[1].replyPlan,{
  sourceId:'reply',targetId:'original',targetIndex:0});
 assert.deepEqual(chrome[1].replyPlan,replyJump127(rows,'reply'));
});
test('v136 missing reply originals are never fake navigation targets',()=>{
 const rows=[row('reply',local(2026,11,21),{reply_to_id:'other-thread'})];
 assert.equal(groupMessageChrome136(rows)[0].replyPlan,null);
});
test('v136 deleted originals cannot become navigable even if loaded',()=>{
 const rows=[row('a',local(2026,11,21),{deleted_at:local(2026,11,21)}),
  row('b',local(2026,11,21),{reply_to_id:'a'})];
 assert.equal(groupMessageChrome136(rows)[1].replyPlan,null);
});
test('v136 deleted reply messages cannot navigate anywhere',()=>{
 const rows=[row('a',local(2026,11,21)),
  row('b',local(2026,11,21),{
   reply_to_id:'a',deleted_at:local(2026,11,21)})];
 assert.equal(groupMessageChrome136(rows)[1].replyPlan,null);
});
test('v136 self-referencing reply cannot become a navigation target',()=>{
 const rows=[row('a',local(2026,11,21),{reply_to_id:'a'})];
 assert.equal(groupMessageChrome136(rows)[0].replyPlan,null);
});
test('v136 local optimistic identifiers can never navigate',()=>{
 const rows=[row('local-1',local(2026,11,21)),
  row('b',local(2026,11,21),{reply_to_id:'local-1'})];
 assert.equal(groupMessageChrome136(rows)[1].replyPlan,null);
});
test('v136 preserves v127 upper bound of 200 verified reply navigation rows',()=>{
 const base=Array.from({length:200},(_,i)=>row('m'+i,local(2026,11,21,12),
   i===199?{reply_to_id:'m0'}:{}));
 assert.equal(groupMessageChrome136(base)[199].replyPlan?.targetIndex,0);
 const larger=[...base,row('m200',local(2026,11,21),{reply_to_id:'m0'})];
 assert.equal(groupMessageChrome136(larger)[200].replyPlan,null);
});
test('v136 two replies can refer to the same valid origin independently',()=>{
 const rows=[row('a',local(2026,11,21)),row('b',local(2026,11,21),
  {reply_to_id:'a'}),row('c',local(2026,11,21),{reply_to_id:'a'})];
 const result=groupMessageChrome136(rows);
 assert.equal(result[1].replyPlan?.targetIndex,0);
 assert.equal(result[2].replyPlan?.targetIndex,0);
});
test('v136 malformed non-array input safely yields no chrome',()=>{
 assert.deepEqual(groupMessageChrome136(null),[]);
 assert.deepEqual(groupMessageChrome136('not a list'),[]);
 assert.deepEqual(groupMessageChrome136({}),[]);
});
test('v136 a 501-message thread does not lose its day labels',()=>{
 const rows=Array.from({length:501},(_,i)=>row(String(i),local(2026,11,21)));
 const output=groupMessageChrome136(rows);
 assert.equal(output.length,501);
 assert.equal(output[500].day,expectedDay(local(2026,11,21)));
 assert.equal(output[500].previousDay,output[499].day);
});
test('v136 long verified thread has accurate last date after many rows',()=>{
 const rows=Array.from({length:1200},(_,i)=>row(String(i),
  local(2026,11,i<800?21:22)));
 const output=groupMessageChrome136(rows);
 assert.equal(output.length,1200);
 assert.notEqual(output[800].day,output[799].day);
 assert.equal(output[1199].day,expectedDay(local(2026,11,22)));
});
test('v136 pure helper neither mutates source array nor any original message',()=>{
 const rows=[row('a',local(2026,11,21)),row('b',local(2026,11,21),{reply_to_id:'a'})];
 const before=JSON.stringify(rows);
 const chrome=groupMessageChrome136(rows);
 assert.equal(JSON.stringify(rows),before);
 assert.notStrictEqual(chrome[0],rows[0]);
});
test('v136 chrome derives only from loaded message records, no external state',()=>{
 const rows=[row('a',local(2026,11,21)),row('b',local(2026,11,21),{reply_to_id:'a'})];
 assert.deepEqual(groupMessageChrome136(rows),groupMessageChrome136(rows));
});
test('v136 groups retain a memoized per-history presentation cache',()=>{
 assert.ok(group.includes("import {groupMessageChrome136} from './groupMessageChrome136'"));
 assert.ok(group.includes('const groupChrome136=useMemo(()=>groupMessageChrome136(visibleMessages),[visibleMessages]);'));
 assert.ok(group.includes('const rowChrome136=groupChrome136[index];'));
});
test('v136 FlatList renders cached day chips instead of formatting dates per row',()=>{
 assert.ok(group.includes("const day=rowChrome136?.day??'';"));
 assert.ok(group.includes("const previous=rowChrome136?.previousDay??'';"));
 assert.ok(group.includes('{day !== previous && <Text style={styles.dayHeader}>{day}</Text>}'));
 assert.ok(!group.includes('dayHeader(item.sent_at)'));
 assert.ok(!group.includes('new Intl.DateTimeFormat('));
});
test('v136 reply preview uses existing authorized v127 plans without repeated scans',()=>{
 assert.ok(group.includes('const replyPlan127=rowChrome136?.replyPlan??null;'));
 assert.ok(!group.includes('item.reply_to_id?replyJump127(visibleMessages,item.id):null'));
 assert.ok(group.includes('onPress={event=>{event.stopPropagation();jumpToReply127(item.id);}'));
 assert.ok(group.includes('function jumpToReply127(sourceId:string){'));
});
test('v136 original search, media, accessibility, and reaction actions remain',()=>{
 for(const phrase of ['findMessageMatches(messages, searchQuery)',
  'data={visibleMessages}','keyExtractor={item => item.id}',
  'openPhoto124(item.id)','onPress={() => void reactToMessage(item.id, reaction.emoji)}',
  'getSenderName(item)','Reply to selected message','accessibilityLabel="Send message"'])
  assert.ok(group.includes(phrase),phrase);
});
test('v136 original keyboard and latest controls remain native and interactive',()=>{
 for(const phrase of ['nearBottom.current = atBottom;',
  'onScrollToIndexFailed={info => {',
  'onContentSizeChange={(_width,height) => {','onLayout={() => {',
  'list.current?.scrollToEnd({ animated: true })',
  'shouldFollowComposer135(searchOpen,nearBottom.current)'])
  assert.ok(group.includes(phrase),phrase);
 // v138 reanchors only when content height genuinely changes, while
 // preserving the intentional Latest animation and search/reply navigation.
 assert.ok(group.includes('if(contentHeightChanged138(lastContentHeight138.current,height)){'));
 assert.ok(group.includes('if (!searchOpen && nearBottom.current) list.current?.scrollToEnd({ animated: false });'));
});
test('v136 previous v134 bubble grouping and sender heading still work',()=>{
 assert.ok(group.includes('chatBubbleGrouping134(visibleMessages)'));
 assert.ok(group.includes('const bubblePosition134=bubblePositions134[index]'));
 assert.ok(group.includes('!mine && !bubblePosition134?.joinedBefore && !albumJoinedBefore188 && (onLoadMembers'));
});
test('v136 group helper has no network calls, credential handling or persistence',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore','AsyncStorage','authorization',
  'onSend(', 'setMessages(', 'setTimeout(', 'setInterval(', 'Clipboard']){
  assert.ok(!helper.includes(forbidden),forbidden);
 }
});
test('v136 helper and group screen still parse as TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['groupMessageChrome136.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
