import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directChromeKeys154,sameDirectChromeKeys154} from '../directChromeReuse154.ts';
import {directMessageChrome132} from '../directMessageChrome132.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const source=read('../DirectChatPanel.tsx');
const helper=read('../directChromeReuse154.ts');
const v132=read('../directMessageChrome132.ts');
const v147=read('../directPoll133.ts');
const row=(id,extra={})=>({
 id,sender_id:'sender',content:'Hi '+id,
 sent_at:'2026-11-21T10:00:00Z',
 reply_to_id:null,deleted_at:null,read_at:null,
 reactions:[],...extra,
});
const make=count=>Array.from({length:count},(_,i)=>row('id-'+i));
const keys=messages=>directChromeKeys154(messages);
const same=(a,b)=>sameDirectChromeKeys154(keys(a),keys(b));

test('v154 empty verified thread fingerprints safely',()=>{
 assert.deepEqual(keys([]),[]);
 assert.equal(same([],[]),true);
});
test('v154 unchanged fresh API objects reuse expensive chrome',()=>{
 const a=make(100),b=a.map(x=>({...x}));
 assert.equal(same(a,b),true);
});
test('v154 exact same snapshot references are reusable',()=>{
 const a=make(100);
 assert.equal(same(a,a),true);
});
test('v154 read timestamp changes never invalidate dates, invite or Reply chrome',()=>{
 const a=make(100),b=a.map(x=>({...x}));
 b[40].read_at='2026-11-21T10:01:00Z';
 assert.equal(same(a,b),true);
});
test('v154 single reaction count change keeps chrome cache stable',()=>{
 const a=make(100),b=a.map(x=>({...x}));
 b[40].reactions=[{emoji:'❤️',mine:true,count:2}];
 assert.equal(same(a,b),true);
});
test('v154 reaction ownership changes keep display chrome stable',()=>{
 const a=[row('a',{reactions:[{emoji:'❤️',mine:false,count:2}]})];
 const b=[row('a',{reactions:[{emoji:'❤️',mine:true,count:2}]})];
 assert.equal(same(a,b),true);
});
test('v154 edited indicator change is independent of original content',()=>{
 const a=[row('a')],b=[row('a',{edited_at:'2026-11-21T10:05:00Z'})];
 assert.equal(same(a,b),true);
});
test('v154 true content edit invalidates cached invitation detection',()=>{
 assert.equal(same([row('a')],[row('a',{content:'Other text'})]),false);
});
test('v154 change of deletion timestamp invalidates chrome',()=>{
 assert.equal(same([row('a')],[row('a',{deleted_at:'2026-11-21T11:00:00Z'})]),false);
});
test('v154 deleted message replacement also invalidates chrome',()=>{
 assert.equal(same([row('a',{deleted_at:'2026-11-21T11:00:00Z'})],[row('a')]),false);
});
test('v154 sender change cannot reuse a possibly identity-dependent chrome row',()=>{
 assert.equal(same([row('a')],[row('a',{sender_id:'other'})]),false);
});
test('v154 sent timestamp changes invalidate day and time formatting',()=>{
 assert.equal(same([row('a')],[row('a',{sent_at:'2026-11-22T10:00:00Z'})]),false);
});
test('v154 reply target change invalidates Reply navigation index',()=>{
 assert.equal(same([row('a')],[row('a',{reply_to_id:'other-id'})]),false);
});
test('v154 removed reply target invalidates Reply navigation index',()=>{
 assert.equal(same([row('a',{reply_to_id:'other-id'})],[row('a')]),false);
});
test('v154 replaced message ID invalidates mapped and indexed rows',()=>{
 assert.equal(same([row('a')],[row('b')]),false);
});
test('v154 appended server message invalidates day and Reply indices',()=>{
 assert.equal(same(make(2),make(3)),false);
});
test('v154 removal of oldest message invalidates previous-day presentation',()=>{
 assert.equal(same(make(3),make(2).map((r,i)=>({...r,id:'id-'+(i+1)}))),false);
});
test('v154 reorder of otherwise same two rows invalidates Reply index',()=>{
 const a=[row('a'),row('b')];
 assert.equal(same(a,[a[1],a[0]]),false);
});
test('v154 one-hundred rows with a single mid-history text edit invalidate',()=>{
 const a=make(100),b=a.map(x=>({...x}));
 b[50].content='updated';
 assert.equal(same(a,b),false);
});
test('v154 snapshot stores primitive copies instead of mutable message refs',()=>{
 const a=[row('a')],snap=keys(a);
 a[0].content='mutated';
 assert.equal(sameDirectChromeKeys154(snap,keys(a)),false);
});
test('v154 snapshot does not alter a verified message or its reactions',()=>{
 const a=[row('a',{reactions:[{emoji:'👍',count:1,mine:true}]})],before=JSON.stringify(a);
 assert.ok(keys(a));
 assert.equal(JSON.stringify(a),before);
});
test('v154 fingerprints never rely on concatenated strings or JSON delimiters',()=>{
 const a=[row('a',{content:'x|y|z'})],b=[row('a',{content:'x|y|z'})];
 assert.equal(same(a,b),true);
 assert.equal(same(a,[row('a',{content:'x|y|\u0000z'})]),false);
});
test('v154 same-looking invalid or oversized input never enables reuse',()=>{
 for(const invalid of [null,undefined,{},[],new Array(201).fill(row('a'))]){
  if(Array.isArray(invalid)&&invalid.length===0)continue;
  const result=keys(invalid);
  assert.equal(result,null);
  assert.equal(sameDirectChromeKeys154(result,keys(make(1))),false);
 }
});
test('v154 exactly two hundred rows retain supported v132 boundary',()=>{
 const a=make(200);
 assert.equal(keys(a).length,200);
 assert.equal(same(a,a.map(x=>({...x}))),true);
});
test('v154 malformed rows fail closed instead of throwing',()=>{
 for(const bad of [null,undefined,{},'nope',{id:4},row('a',{sent_at:42}),row('a',{content:null})])
  assert.equal(keys([bad]),null);
});
test('v154 null keys and mismatched lengths cannot reuse stale result',()=>{
 assert.equal(sameDirectChromeKeys154(null,null),false);
 assert.equal(sameDirectChromeKeys154(keys([]),null),false);
 assert.equal(sameDirectChromeKeys154(keys(make(1)),keys(make(2))),false);
});
test('v154 real chrome is stable under read/reaction-only edits',()=>{
 const a=[row('a'),row('b')],b=[{...a[0],read_at:'now',reactions:[{emoji:'😂',count:1,mine:true}]},{...a[1]}];
 assert.equal(same(a,b),true);
 // Both versions would independently produce the same expensive UI chrome.
 assert.deepEqual(directMessageChrome132(a,Date.parse('2026-11-21T12:00:00Z')),
   directMessageChrome132(b,Date.parse('2026-11-21T12:00:00Z')));
});
test('v154 React cache is scoped to same exact owner, peer and access token',()=>{
 for(const field of ['previous.userId===userId','previous.peerId===peer.user_id',
  'previous.token===token','previous.day===localDay132',
  'sameDirectChromeKeys154(previous.keys,chromeKeys154)'])
  assert.ok(source.includes(field),field);
});
test('v154 cache written after React commit, never during speculative render',()=>{
 const calc=source.slice(source.indexOf('const messageChrome132=useMemo(()=>{'),
   source.indexOf('const loadedDirectDays141='));
 assert.ok(calc.includes('return directMessageChrome132(messages);'));
 assert.ok(calc.includes('useEffect(()=>{\n    chromeCache154.current={'));
 assert.ok(!calc.includes('chromeCache154.current={') ||
  calc.indexOf('chromeCache154.current={')>calc.indexOf('useEffect(()=>{'));
});
test('v154 reacts to local midnight and historical day rollover',()=>{
 assert.ok(source.includes('const localDay132=new Date().toDateString();'));
 assert.ok(source.includes('previous.day===localDay132'));
 assert.ok(source.includes('[messages,chromeKeys154,localDay132,userId,peer.user_id,token]'));
});
test('v154 server read, send and outbox contracts remain unchanged',()=>{
 assert.ok(source.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(source.includes('setMessages(old=>mergeDirectMessages(old,[saved]))'));
 assert.ok(source.includes('visibleDirectMessages131(messages,scopedPending275)'));
 assert.ok(v147.includes('return old&&sameDirectRow133(old,row)?old:row;'));
});
test('v154 actual view still uses current chrome for every confirmed row',()=>{
 assert.ok(source.includes('const rowChrome132=messageChrome132[index];'));
 assert.ok(source.includes('const bubblePosition134=bubblePositions134[index];'));
 assert.ok(source.includes('const invitation72=rowChrome132?.invitation??null;'));
 assert.ok(source.includes('const replyPlan127=rowChrome132?.replyPlan??null;'));
});
test('v154 helper contains no network, auth storage, timers, global memo or mutations',()=>{
 for(const s of ['fetch(', 'api(', 'setInterval(', 'AsyncStorage','SecureStore',
  'let lastChrome','const globalCache','WeakMap','setMessages('])
  assert.ok(!helper.includes(s),s);
});
test('v154 existing v132 chrome still builds v143 reply indices and time labels',()=>{
 assert.ok(v132.includes('replyPlans143(messages)'));
 assert.ok(v132.includes('chatDayLabel121(message.sent_at,now)'));
 assert.ok(v132.includes('parseActivityInvitation72(message.content)'));
});
test('v154 touched source parses cleanly as TS and TSX',()=>{
 for(const [name,text,kind] of [
  ['directChromeReuse154.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',source,ts.ScriptKind.TSX]
 ]){
  const file=ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(file.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
