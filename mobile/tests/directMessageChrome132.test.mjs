import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {directMessageChrome132,directNearLatest132} from '../directMessageChrome132.ts';
import {chatDayLabel121} from '../chatChrome121.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../directMessageChrome132.ts');
const direct=read('../DirectChatPanel.tsx');
const directPoll133=read('../directPoll133.ts');
const now=new Date(2026,10,21,14,0,0).getTime();
const stamp=(year,month,day,hour=12)=>new Date(year,month-1,day,hour).toISOString();
const row=(id,sent_at,extra={})=>({id,sender_id:'self',content:'Hello',sent_at,...extra});

test('v132 empty thread produces no display rows',()=>{
 assert.deepEqual(directMessageChrome132([],now),[]);
});
test('v132 invalid or oversized input never allocates unbounded display rows',()=>{
 assert.deepEqual(directMessageChrome132(null,now),[]);
 assert.deepEqual(directMessageChrome132('bad',now),[]);
 assert.deepEqual(directMessageChrome132(Array.from({length:201},(_,i)=>row(String(i),stamp(2026,11,21))),now),[]);
});
test('v132 invalid now never pretends dates are valid',()=>{
 assert.deepEqual(directMessageChrome132([row('a',stamp(2026,11,21))],Infinity),[]);
 assert.deepEqual(directMessageChrome132([row('a',stamp(2026,11,21))],NaN),[]);
});
test('v132 date separators are derived once for consecutive same-day messages',()=>{
 const messages=[row('a',stamp(2026,11,21,9)),row('b',stamp(2026,11,21,13))];
 const result=directMessageChrome132(messages,now);
 assert.equal(result.length,2);
 assert.equal(result[0].dayLabel,'Today');
 assert.equal(result[0].previousDayLabel,'');
 assert.equal(result[1].dayLabel,'Today');
 assert.equal(result[1].previousDayLabel,'Today');
});
test('v132 local midnight boundaries still produce the correct Yesterday divider',()=>{
 const messages=[row('a',stamp(2026,11,20,23)),row('b',stamp(2026,11,21,1))];
 const [before,after]=directMessageChrome132(messages,now);
 assert.equal(before.dayLabel,'Yesterday');
 assert.equal(after.dayLabel,'Today');
 assert.equal(after.previousDayLabel,'Yesterday');
});
test('v132 timestamps retain existing local time formatting without inventing seconds',()=>{
 const sent=stamp(2026,11,21,10);
 const value=directMessageChrome132([row('a',sent)],now)[0];
 assert.equal(value.timeLabel,new Date(sent).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
});
test('v132 malformed time never renders an imaginary time or day',()=>{
 const row132=directMessageChrome132([row('a','not-a-timestamp')],now)[0];
 assert.equal(row132.timeLabel,'');
 assert.equal(row132.dayLabel,'');
});
test('v132 date-chip labels reuse proven chatDayLabel121 logic',()=>{
 const sent=stamp(2024,7,8);
 assert.equal(directMessageChrome132([row('a',sent)],now)[0].dayLabel,
   chatDayLabel121(sent,now));
});
test('v132 ordinary prose does not become an activity invitation',()=>{
 assert.equal(directMessageChrome132([row('a',stamp(2026,11,21))],now)[0].invitation,null);
});
test('v132 only strict v72 invitation content gets a local preview, no availability claim',()=>{
 const title='Morning hike';
 const content=['✨ ActivityMap invitation','','Morning hike',
   '📅 21 Nov 2026, 10:00','📍 Riverside Park','',
   'Check availability in ActivityMap before joining.',
   `Open ActivityMap → Explore and search for "${title}".`].join('\n');
 const parsed=directMessageChrome132([row('a',stamp(2026,11,21),{content})],now)[0].invitation;
 assert.equal(parsed?.title,title);
 assert.equal(parsed?.location,'Riverside Park');
 assert.equal(parsed?.when,'21 Nov 2026, 10:00');
});
test('v132 deleted invitation contents are never previewed',()=>{
 const m=row('a',stamp(2026,11,21),{
  content:'✨ ActivityMap invitation',deleted_at:'2026-11-21T10:00:00Z',
 });
 assert.equal(directMessageChrome132([m],now)[0].invitation,null);
});
test('v132 reply links only target already-loaded, undeleted real messages',()=>{
 const data=[
  row('a',stamp(2026,11,21)),
  row('b',stamp(2026,11,21),{reply_to_id:'a'}),
  row('c',stamp(2026,11,21),{reply_to_id:'missing'}),
 ];
 const chrome=directMessageChrome132(data,now);
 assert.equal(chrome[0].replyPlan,null);
 assert.deepEqual(chrome[1].replyPlan,{sourceId:'b',targetId:'a',targetIndex:0});
 assert.equal(chrome[2].replyPlan,null);
});
test('v132 deleted reply originals cannot become private navigation targets',()=>{
 const data=[
  row('a',stamp(2026,11,21),{deleted_at:'2026-11-21T12:00:00Z'}),
  row('b',stamp(2026,11,21),{reply_to_id:'a'}),
 ];
 assert.equal(directMessageChrome132(data,now)[1].replyPlan,null);
});
test('v132 local outgoing IDs never become authenticated reply destinations',()=>{
 const data=[
  row('local-direct-1',stamp(2026,11,21)),
  row('b',stamp(2026,11,21),{reply_to_id:'local-direct-1'}),
 ];
 assert.equal(directMessageChrome132(data,now)[1].replyPlan,null);
});
test('v132 metadata model does not mutate server-loaded message objects',()=>{
 const data=[row('a',stamp(2026,11,21)),row('b',stamp(2026,11,21),{reply_to_id:'a'})];
 const snapshot=JSON.stringify(data);
 directMessageChrome132(data,now);
 assert.equal(JSON.stringify(data),snapshot);
});
test('v132 near-latest threshold retains existing 90pt behavior at the boundary',()=>{
 assert.equal(directNearLatest132(500,400,990),true);
 assert.equal(directNearLatest132(499,400,990),false);
 assert.equal(directNearLatest132(0,600,590),true);
});
test('v132 corrupt scroll measurements cannot trigger fake follow-latest state',()=>{
 for(const bad of [NaN,Infinity,-Infinity]){
   assert.equal(directNearLatest132(bad,400,1000),false);
   assert.equal(directNearLatest132(100,bad,1000),false);
   assert.equal(directNearLatest132(100,400,bad),false);
 }
 assert.equal(directNearLatest132(0,-1,1000),false);
 assert.equal(directNearLatest132(0,300,1000,-1),false);
});
test('v132 actual DM integrates cached rows in the existing verified message list',()=>{
 assert.ok(direct.includes('const messageChrome132=useMemo(()=>{'));
 assert.ok(direct.includes('sameDirectChromeKeys154(previous.keys,chromeKeys154)'));
 assert.ok(direct.includes('const rowChrome132=messageChrome132[index];'));
 assert.ok(direct.includes('renderItem={({item:message,index})=>{'));
 assert.ok(direct.includes('const replyPlan127=rowChrome132?.replyPlan??null;'));
 assert.ok(direct.includes('const invitation72=rowChrome132?.invitation??null;'));
 assert.ok(direct.includes("rowChrome132?.timeLabel??''"));
 assert.ok(direct.includes('day121!==previousDay121'));
});
test('v132 scroll state only changes when crossing the latest boundary',()=>{
 assert.ok(direct.includes('const bottom=directNearLatest132('));
 assert.ok(direct.includes('if(followLatest.current!==bottom){'));
 assert.ok(direct.includes('followLatest.current=bottom;setAtBottom(bottom);'));
 assert.ok(direct.includes('keyboardDismissMode={Platform.OS===\'ios\'?\'interactive\':\'on-drag\'}'));
});
test('v132 metadata never influences permission, delivery, or new network requests',()=>{
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'setMessages(', 'setDraft(', 'sendLock'])
   assert.ok(!helper.includes(forbidden),forbidden);
 assert.ok(direct.includes('setMessages(before=>reconcileDirectPoll133(before,rows))'));
 assert.ok(directPoll133.includes('const merged=mergeDirectMessages(previous,incoming)'),
  'v133 polling must still merge server-confirmed messages with existing history');
 assert.ok(direct.includes('setPendingDirect131(rows=>'));
 assert.ok(direct.includes('findMessageMatches(messages,searchText)'));
 assert.ok(direct.includes('listChatInvitations78(messages)'));
});
test('v132 changed files parse as TS/TSX for Expo SDK 58',()=>{
 for(const [name,source,kind] of [
  ['directMessageChrome132.ts',helper,ts.ScriptKind.TS],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const tree=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(tree.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
