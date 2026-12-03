import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {browseInvitationGroups83,invitationGroupForStart83} from '../invitationGroups83.ts';
import {listChatInvitations78} from '../invitationBrowse78.ts';
import {organizeChatInvitations82} from '../invitationSchedule82.ts';
import {invitationPage79} from '../invitationList79.ts';
import {buildActivityInvitation} from '../activityShare.ts';

const chat=readFileSync(new URL('../DirectChatPanel.tsx',import.meta.url),'utf8');
const helper=readFileSync(new URL('../invitationGroups83.ts',import.meta.url),'utf8');
const sender='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const base=Date.parse('2026-11-01T00:00:00Z');
const at=(year,month,day,hour=12,minute=0)=>
  new Date(year,month-1,day,hour,minute,0,0).getTime();
const now=at(2026,11,18,10);
function make(n,year,month,day,hour=12,changes={}){
  const start=at(year,month,day,hour);
  const event={title:'Event '+n,location_name:'Campus '+n,
    start_at:new Date(start).toISOString(),end_at:new Date(start+7200000).toISOString(),
    status:'ACTIVE',registration_open:true};
  return {id:String(n).padStart(8,'0')+'-0000-4000-8000-000000000001',
    sender_id:sender,content:buildActivityInvitation(event,base),
    sent_at:new Date(base+n*60000).toISOString(),
    read_at:null,deleted_at:null,...changes};
}
const rows=[
  make(1,2026,11,18,12), // Today
  make(2,2026,11,19,12), // This week
  make(3,2026,11,22,12), // Sunday, this week
  make(4,2026,11,23,12), // Monday, later
  make(5,2026,12,1,12),  // Later month
  make(6,2026,11,17,12), // Past
  make(7,2026,11,18,9),  // Earlier today -> past
  make(8,2026,11,25,12), // Unparseable shared event time
];
rows[7].content=rows[7].content.replace(/📅 [^\n]+/,'📅 Time to be confirmed');
const cards=listChatInvitations78(rows);
const byId=new Map(rows.map(row=>[row.id,row]));
const group=(selected='all',list=cards,map=byId,clock=now)=>
  browseInvitationGroups83(list,map,selected,clock);
const counts=result=>Object.fromEntries(result.counts.map(item=>[item.id,item.count]));

test('v83 Today / This week / Later use Monday-first local calendar boundaries',()=>{
  assert.equal(invitationGroupForStart83(at(2026,11,18,10),now),'today');
  assert.equal(invitationGroupForStart83(at(2026,11,18,12),now),'today');
  assert.equal(invitationGroupForStart83(at(2026,11,19),now),'week');
  assert.equal(invitationGroupForStart83(at(2026,11,22,23),now),'week');
  assert.equal(invitationGroupForStart83(at(2026,11,23),now),'later');
});

test('v83 earlier-today events, past dates and unknown dates remain Past/unclear',()=>{
  assert.equal(invitationGroupForStart83(at(2026,11,18,9),now),'older');
  assert.equal(invitationGroupForStart83(at(2026,11,17),now),'older');
  assert.equal(invitationGroupForStart83(null,now),'older');
  assert.equal(invitationGroupForStart83(NaN,now),'older');
  assert.equal(invitationGroupForStart83(Infinity,now),'older');
});

test('v83 group totals reflect actual validated invitations including unknown dates',()=>{
  assert.deepEqual(counts(group()),{all:8,today:1,week:2,later:2,older:3});
  assert.deepEqual(group().counts.map(x=>x.label),
    ['All','Today','This week','Later','Past / unclear']);
});

test('v83 each group filters to just its own valid messages',()=>{
  assert.deepEqual(group('today').rows.map(x=>x.title),['Event 1']);
  assert.deepEqual(group('week').rows.map(x=>x.title),['Event 2','Event 3']);
  assert.deepEqual(group('later').rows.map(x=>x.title),['Event 4','Event 5']);
  assert.deepEqual(group('older').rows.map(x=>x.title),['Event 6','Event 7','Event 8']);
});

test('v83 unknown time is Past/unclear, never listed as a future event',()=>{
  assert.equal(group().counts.at(-1).count,3);
  assert.equal(group('older').rows.at(-1).title,'Event 8');
  assert.equal(group('today').rows.some(x=>x.title==='Event 8'),false);
  assert.equal(group('later').rows.some(x=>x.title==='Event 8'),false);
});

test('v83 All preserves v82 chronological order and never mutates source',()=>{
  assert.deepEqual(group('all').rows.map(x=>x.id),cards.map(x=>x.id));
  const originalCards=JSON.stringify(cards),originalMessages=JSON.stringify(rows);
  group('week');group('older');group('later');
  assert.equal(JSON.stringify(cards),originalCards);
  assert.equal(JSON.stringify(rows),originalMessages);
});

test('v83 selection preserves v82 event-date sort within a group',()=>{
  const sorted=organizeChatInvitations82(cards,byId,'event-soonest','all',now);
  const week=browseInvitationGroups83(sorted,byId,'week',now).rows;
  assert.deepEqual(week.map(x=>x.title),['Event 3','Event 2']);
  assert.deepEqual(invitationPage79(week,0).rows.map(x=>x.title),
    ['Event 2','Event 3']);
});

test('v83 paging counts only members of the selected group',()=>{
  const later=group('later').rows;
  assert.equal(invitationPage79(later,0).total,2);
  assert.equal(invitationPage79(later,0).pages,1);
  assert.equal(group('today').rows.length,1);
});

test('v83 Monday becomes Later when the current date is Sunday',()=>{
  const sunday=at(2026,11,22,9);
  assert.equal(invitationGroupForStart83(at(2026,11,22,19),sunday),'today');
  assert.equal(invitationGroupForStart83(at(2026,11,23,0),sunday),'later');
});

test('v83 year change and leap-year Monday boundaries are local',()=>{
  const dec=at(2026,12,31,10);
  assert.equal(invitationGroupForStart83(at(2027,1,1,12),dec),'week');
  assert.equal(invitationGroupForStart83(at(2027,1,4,10),dec),'later');
  const leap=at(2028,2,28,9);
  assert.equal(invitationGroupForStart83(at(2028,2,29,12),leap),'week');
});

test('v83 deleted and edited-away DMs are removed from group counts',()=>{
  const edited=new Map(byId);
  edited.set(rows[0].id,{...rows[0],deleted_at:'2026-11-18T14:00:00Z'});
  edited.set(rows[1].id,{...rows[1],content:'ordinary text'});
  const c=counts(group('all',cards,edited));
  assert.equal(c.today,0);
  assert.equal(c.week,1);
  assert.equal(c.all,6);
});

test('v83 malformed selection, clocks or unbounded input fail closed',()=>{
  for(const bad of ['yesterday',null,0,{},'']){
    assert.deepEqual(group(bad).rows,[]);
    assert.equal(group(bad).selected,'all');
  }
  assert.deepEqual(group('all',cards,byId,NaN).rows,[]);
  assert.deepEqual(group('all',cards,byId,Infinity).rows,[]);
  assert.deepEqual(group('all',cards,{}).rows,[]);
  assert.deepEqual(group('all',new Array(101).fill(cards[0])).rows,[]);
  const large=new Map(Array.from({length:101},(_,i)=>[String(i),rows[0]]));
  assert.deepEqual(group('all',cards,large).rows,[]);
});

test('v83 groups only loaded private messages, never a new backend query',()=>{
  for(const bad of ['fetch(', 'api(', 'AsyncStorage','SecureStore','setInterval(', '/join']){
    assert.ok(!helper.includes(bad),bad);
  }
  assert.ok(helper.includes('invitationCardDetails81(card,messages.get(card.id))'));
  assert.ok(helper.includes('invitationStartHint82(details.when)'));
});

test('v83 group chips display true totals with accessible selected states',()=>{
  assert.ok(chat.includes('invitationGroups83.counts.map(group=>'));
  assert.ok(chat.includes('Show '));
  assert.ok(chat.includes('invitations, '));
  assert.ok(chat.includes('accessibilityState={{selected:invitationGroup83===group.id}}'));
  assert.ok(chat.includes('setInvitationGroup83(group.id);'));
  assert.ok(chat.includes('setInvitationListPage79(0);'));
  assert.ok(chat.includes('group.label} · {group.count}'));
});

test('v83 groups apply after title, sender, sort and upcoming, before paging',()=>{
  assert.ok(chat.includes('const orderedInvitations82=useMemo(()=>organizeChatInvitations82('));
  assert.ok(chat.includes('filteredInvitations80,messageById,invitationSort82,invitationWindow82,now82'));
  assert.ok(chat.includes('browseInvitationGroups83(orderedInvitations82,messageById,invitationGroup83,now82)'));
  assert.ok(chat.includes('const invitationGroups83=useMemo(()=>'));
  assert.ok(chat.includes('invitationPage79(invitationGroups83.rows,invitationListPage79)'));
  assert.ok(chat.includes('invitationGroups83.rows.length===0'));
});

test('v83 does not change DM navigation, Explore verification or manual Send',()=>{
  assert.ok(chat.includes('focusInvitation79(item);'));
  assert.ok(chat.includes('onPress={jumpToInvitation77}'));
  assert.ok(chat.includes('navigateChatInvitation78(invitationCards78,focusedInvitationId77,direction)'));
  assert.ok(chat.includes('onOpenActivity74(current)'));
  assert.ok(chat.includes('Checks public Explore; does not reserve or join'));
  assert.ok(chat.includes('onPress={()=>void send()}'));
});

test('v83 account switching and Clear filters reset date groups',()=>{
  assert.ok(chat.includes("setInvitationGroup83('all');"));
  assert.ok(chat.includes('},[peerId,userId,token]);'));
  assert.ok(chat.includes('accessibilityLabel="Clear invitation filters"'));
  assert.ok(chat.includes('Browse by event date · week starts Monday'));
  assert.ok(chat.includes('Past / unclear') || helper.includes('Past / unclear'));
});

test('v83 TSX parses and v81 sibling button structure remains intact',()=>{
  const source=ts.createSourceFile('DirectChatPanel.tsx',chat,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert.deepEqual(source.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')),[]);
  assert.match(chat, /<\/Pressable>\s*\{action81&&<Pressable\b/);
  assert.ok(chat.includes('{!!error&&<Text style={styles.error}>{error}</Text>}'));
});
