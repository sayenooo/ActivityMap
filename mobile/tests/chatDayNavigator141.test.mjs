import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {loadedDayChoices141,loadedDayPage141} from '../chatDayNavigator141.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const helper=read('../chatDayNavigator141.ts');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const row=(id,day,extra={})=>({id,sent_at:`2026-11-${day}T12:00:00Z`,...extra});
const chrome=(day)=>({day});
const dchrome=(dayLabel)=>({dayLabel});
const three=[row('a','17'),row('b','18'),row('c','19')];

test('v141 empty verified group history provides no invented date choices',()=>{
 assert.deepEqual(loadedDayChoices141([],[]),[]);
});
test('v141 one loaded group date gives one real jump target',()=>{
 assert.deepEqual(loadedDayChoices141([row('a','17')],[chrome('Tue, 17 Nov 2026')]),[
  {id:'a',index:0,label:'Tue, 17 Nov 2026'}]);
});
test('v141 multiple group dates use first message of each real local day',()=>{
 const rows=[row('a','17'),row('b','17'),row('c','18'),row('d','19')];
 const labels=[chrome('17 Nov'),chrome('17 Nov'),chrome('18 Nov'),chrome('19 Nov')];
 assert.deepEqual(loadedDayChoices141(rows,labels),[
  {id:'a',index:0,label:'17 Nov'},
  {id:'c',index:2,label:'18 Nov'},
  {id:'d',index:3,label:'19 Nov'}]);
});
test('v141 a private day navigator accepts already computed Today and Yesterday',()=>{
 assert.deepEqual(loadedDayChoices141([row('a','17'),row('b','18')],[
  dchrome('Yesterday'),dchrome('Today')]),[
  {id:'a',index:0,label:'Yesterday'},{id:'b',index:1,label:'Today'}]);
});
test('v141 a private day navigator never relies on message body or sender names',()=>{
 const rows=[{...row('a','17'),content:'secret',sender_id:'unknown'}];
 const before=JSON.stringify(rows);
 assert.deepEqual(loadedDayChoices141(rows,[dchrome('Yesterday')]),[
  {id:'a',index:0,label:'Yesterday'}]);
 assert.equal(JSON.stringify(rows),before);
});
test('v141 deleted first message is skipped and next same-day confirmed row is used',()=>{
 const rows=[row('a','17',{deleted_at:'now'}),row('b','17'),row('c','18')];
 assert.deepEqual(loadedDayChoices141(rows,[chrome('17 Nov'),chrome('17 Nov'),chrome('18 Nov')]),[
  {id:'b',index:1,label:'17 Nov'},{id:'c',index:2,label:'18 Nov'}]);
});
test('v141 deleted-only day is not presented as a valid jump target',()=>{
 assert.deepEqual(loadedDayChoices141([row('a','17',{deleted_at:'now'})],[chrome('17 Nov')]),[]);
});
test('v141 pending local optimistic message cannot invent a date',()=>{
 assert.deepEqual(loadedDayChoices141([row('local-123','17')],[chrome('17 Nov')]),[]);
});
test('v141 malformed message IDs are skipped',()=>{
 for(const id of ['',null,123,{},'a'.repeat(129),'local-outbox']){
  assert.deepEqual(loadedDayChoices141([row(id,'17')],[chrome('17 Nov')]),[]);
 }
});
test('v141 invalid or empty timestamps cannot invent a day',()=>{
 for(const sent_at of ['',null,undefined,'not-a-date',''] ){
  assert.deepEqual(loadedDayChoices141([row('a','17',{sent_at})],[chrome('17 Nov')]),[]);
 }
});
test('v141 duplicate message ID cannot become two date jump targets',()=>{
 const rows=[row('a','17'),row('a','18'),row('b','19')];
 assert.deepEqual(loadedDayChoices141(rows,[chrome('17'),chrome('18'),chrome('19')]),[
  {id:'a',index:0,label:'17'},{id:'b',index:2,label:'19'}]);
});
test('v141 repeated group label is deduplicated even after a malformed row',()=>{
 const rows=[row('a','17'),row('broken','18',{sent_at:'oops'}),row('b','17')];
 assert.deepEqual(loadedDayChoices141(rows,[chrome('17'),chrome('not valid'),chrome('17')]),[
  {id:'a',index:0,label:'17'}]);
});
test('v141 malformed and missing label entries cannot create fake dates',()=>{
 for(const label of ['',null,undefined,{},42, '\nToday','x'.repeat(81)]){
  assert.deepEqual(loadedDayChoices141([row('a','17')],[{day:label}]),[]);
 }
});
test('v141 mismatched message and computed-label counts fail closed',()=>{
 assert.deepEqual(loadedDayChoices141([row('a','17')],[]),[]);
 assert.deepEqual(loadedDayChoices141([],[chrome('17')]),[]);
});
test('v141 malformed collection inputs fail closed',()=>{
 for(const bad of [null,undefined,'abc',{},42]){
  assert.deepEqual(loadedDayChoices141(bad,[chrome('17')]),[]);
  assert.deepEqual(loadedDayChoices141([row('a','17')],bad),[]);
 }
});
test('v141 helper bounds pathological or untrusted 501-message collections',()=>{
 const rows=Array.from({length:501},(_,i)=>row(String(i),'17'));
 const labels=rows.map(()=>chrome('17 Nov'));
 assert.deepEqual(loadedDayChoices141(rows,labels),[]);
});
test('v141 500 already loaded valid messages remain eligible',()=>{
 const rows=Array.from({length:500},(_,i)=>row('id'+i,'17'));
 const labels=rows.map(()=>chrome('17 Nov'));
 assert.equal(loadedDayChoices141(rows,labels).length,1);
});
test('v141 no day page for an empty or malformed list',()=>{
 for(const bad of [[],null,undefined,'no',{},42]){
  assert.deepEqual(loadedDayPage141(bad,0),{
   items:[],page:0,pages:0,canOlder:false,canNewer:false});
 }
});
test('v141 first page presents latest six days, in chronological order',()=>{
 const days=Array.from({length:14},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 const view=loadedDayPage141(days,0);
 assert.deepEqual(view.items.map(day=>day.id),['id8','id9','id10','id11','id12','id13']);
 assert.equal(view.pages,3);
 assert.equal(view.canOlder,true);
 assert.equal(view.canNewer,false);
});
test('v141 older loaded date page is the exact six preceding days',()=>{
 const days=Array.from({length:14},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 const view=loadedDayPage141(days,1);
 assert.deepEqual(view.items.map(day=>day.id),['id2','id3','id4','id5','id6','id7']);
 assert.equal(view.canOlder,true);
 assert.equal(view.canNewer,true);
});
test('v141 final oldest page contains only remaining dates',()=>{
 const days=Array.from({length:14},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 const view=loadedDayPage141(days,2);
 assert.deepEqual(view.items.map(day=>day.id),['id0','id1']);
 assert.equal(view.canOlder,false);
 assert.equal(view.canNewer,true);
});
test('v141 one loaded date page never enables pagination',()=>{
 const view=loadedDayPage141([{id:'a',label:'Today',index:0}],0);
 assert.equal(view.pages,1);
 assert.equal(view.canOlder,false);
 assert.equal(view.canNewer,false);
});
test('v141 out-of-range pages clamp to a real page instead of inventing dates',()=>{
 const days=Array.from({length:9},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 assert.equal(loadedDayPage141(days,500).page,1);
 assert.equal(loadedDayPage141(days,-3).page,0);
 assert.equal(loadedDayPage141(days,null).page,0);
});
test('v141 malformed page indices never skip content',()=>{
 const days=Array.from({length:8},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 for(const index of [NaN,Infinity,-Infinity,1.5,'1',{},[],true,undefined])
  assert.equal(loadedDayPage141(days,index).page,0);
});
test('v141 bounded custom page sizes work without mutating the list',()=>{
 const days=Array.from({length:8},(_,i)=>({id:'id'+i,index:i,label:'day '+i}));
 const before=JSON.stringify(days);
 assert.deepEqual(loadedDayPage141(days,0,2).items.map(x=>x.id),['id6','id7']);
 assert.deepEqual(loadedDayPage141(days,0,12).items.map(x=>x.id),days.map(x=>x.id));
 assert.equal(JSON.stringify(days),before);
});
test('v141 invalid custom page size fails closed',()=>{
 const days=[{id:'a',index:0,label:'Today'}];
 for(const size of [0,-1,1.5,13,NaN,Infinity])
  assert.equal(loadedDayPage141(days,0,size).items.length,0);
});
test('v141 group navigator derives choices from memoized v136 date metadata',()=>{
 assert.ok(group.includes('loadedDayChoices141(visibleMessages,groupChrome136)'));
 assert.ok(group.includes('const groupChrome136=useMemo(()=>groupMessageChrome136(visibleMessages),[visibleMessages]);'));
 assert.ok(group.includes('const groupDayPage141=loadedDayPage141(loadedGroupDays141,dayPage141)'));
});
test('v141 DM navigator derives choices from current v154-cached v132 metadata',()=>{
 assert.ok(direct.includes('loadedDayChoices141(messages,messageChrome132)'));
 assert.ok(direct.includes('const messageChrome132=useMemo(()=>{'));
 assert.ok(direct.includes('sameDirectChromeKeys154(previous.keys,chromeKeys154)'));
 assert.ok(direct.includes('return directMessageChrome132(messages);'));
 assert.ok(direct.includes('const directDayPage141=loadedDayPage141(loadedDirectDays141,dayPage141)'));
});
test('v141 group day picker is opt-in and shown only with multiple loaded dates',()=>{
 assert.ok(group.includes('!membersOpen&&!searchOpen&&loadedGroupDays141.length>1'));
 assert.ok(group.includes('accessibilityState={{expanded:dayBrowseOpen141}}'));
 assert.ok(group.includes('dayBrowseOpen141&&<View style={styles.dayBrowsePanel141}>'));
});
test('v141 private day picker is opt-in and shown only with multiple loaded dates',()=>{
 assert.ok(direct.includes('!searchOpen&&loadedDirectDays141.length>1'));
 assert.ok(direct.includes('accessibilityState={{expanded:dayBrowseOpen141}}'));
 assert.ok(direct.includes('dayBrowseOpen141&&<View style={styles.dayBrowsePanel141}>'));
});
test('v141 group date selection navigates only to a current authorized row',()=>{
 assert.ok(group.includes('const choice=loadedGroupDays141.find(day=>day.id===dayId);'));
 assert.ok(group.includes('!visibleMessages.some(row=>row.id===dayId&&!row.deleted_at)'));
 assert.ok(group.includes('scrollToReplyRow127(dayId);'));
 assert.ok(group.includes('setReplyHighlightId127(dayId);'));
});
test('v141 private date selection uses only current message positions',()=>{
 assert.ok(direct.includes('const choice=loadedDirectDays141.find(day=>day.id===dayId);'));
 assert.ok(direct.includes('!messages.some(row=>row.id===dayId&&!row.deleted_at)'));
 assert.ok(direct.includes('scrollToPrivateReply127(dayId);'));
 assert.ok(direct.includes('setReplyHighlight127(dayId);'));
});
test('v141 both chats provide disabled-state-aware older and newer controls',()=>{
 for(const screen of [group,direct]){
  assert.ok(screen.includes('accessibilityState={{disabled:!'));
  assert.ok(screen.includes('style={styles.dayBrowseChip141}'));
  assert.ok(screen.includes('onPress={()=>setDayPage141('));
  assert.ok(screen.includes('minHeight:44'));
 }
});
test('v141 selectors never show unknown days outside authenticated loaded history',()=>{
 assert.ok(group.includes('loadedGroupDays141.find(day=>day.id===dayId)'));
 assert.ok(direct.includes('loadedDirectDays141.find(day=>day.id===dayId)'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('api('));
});
test('v141 account and chat switches clear the open picker and page cursor',()=>{
 assert.ok(group.includes('[activityId,userId,authToken]'));
 assert.ok(direct.includes('[peerId,userId,token]'));
 for(const screen of [group,direct])
  assert.ok(screen.includes('setDayBrowseOpen141(false);setDayPage141(0)'));
});
test('v141 active search closes date picker without hijacking selected result',()=>{
 for(const screen of [group,direct])
  assert.ok(screen.includes('useEffect(()=>{if(searchOpen)setDayBrowseOpen141(false);},[searchOpen]);'));
 assert.ok(group.includes('setSelectedMatchId(matches[index].id)'));
 assert.ok(direct.includes('setActiveMatchId(selected.id)'));
});
test('v141 date navigation clears an old reply return path instead of faking a new link',()=>{
 for(const screen of [group,direct]){
  assert.ok(screen.includes('setReplyJourney127(null);'));
  assert.ok(screen.includes('setDayBrowseOpen141(false);'));
 }
});
test('v141 date picker remains read-only and preserves existing message interactions',()=>{
 assert.ok(group.includes('onPress={sendSelectedReply}'));
 assert.ok(direct.includes('onPress={()=>void send()}'));
 assert.ok(group.includes('const MEDIA_UPLOADS_PAUSED = true;'));
 assert.ok(group.includes('messageSwipe128(dx,dy,'));
 assert.ok(direct.includes('messageSwipe128(dx,dy,'));
});
test('v141 pure helper never reads or stores message body, identity or credentials',()=>{
 for(const forbidden of ['content', 'sender_id','authToken','SecureStore','AsyncStorage','fetch(', 'api(', 'onSend(', 'setMessages('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v141 helper and two edited screens parse as TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['chatDayNavigator141.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
