import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chatWindowOpen119} from '../chatWindow119.ts';

const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
const event={status:'ACTIVE',start_at:'2026-11-26T09:00:00Z',end_at:'2026-11-26T10:00:00Z'};
const end=Date.parse(event.end_at);

test('v308 stale chat shortcuts must recheck the exact scheduled end',()=>{
 assert.equal(chatWindowOpen119(event,end-1),true);
 assert.equal(chatWindowOpen119(event,end),false);
 assert.equal(chatWindowOpen119(event,end+1),false);
 for(const status of ['CANCELLED','COMPLETED'])
  assert.equal(chatWindowOpen119({...event,status},end-1),false);
});

test('v308 group chat entry callbacks have tap-time closure checks',()=>{
 const segments=[
  ['function openChatFromInbox(row: InboxRow)',"setJoinedChatOrigin('chats')",'chatWindowOpen119(activity, Date.now())'],
  ['onOpenChat={p =>',"setJoinedChatOrigin('joined')",'chatWindowOpen119(p.activity, Date.now())'],
  ['onOpenMessages={activity =>',"setJoinedChatOrigin('organize')",'chatWindowOpen119(activity, Date.now())'],
  ['onOpenMembers67={() =>','setChatMembersIntent67(true)','chatWindowOpen119(selected,Date.now())'],
  ['const activity = known ?? await api<Activity>',"setJoinedChatOrigin('chats')",'chatWindowOpen119(activity, Date.now())'],
 ];
 for(const [from,to,check] of segments){
  const start=app.indexOf(from),finish=app.indexOf(to,start);
  assert.ok(start>=0&&finish>start,from);
  assert.ok(app.slice(start,finish).includes(check),from);
 }
});

test('v308 expired return to group chat falls through to normal Details back navigation',()=>{
 assert.ok(app.includes("returning99?.source==='details'&&token&&chat&&isForeground&&chatWindowOpen119(selected,Date.now())"));
 assert.ok(app.includes("returning99?.source==='standalone'&&token&&isForeground&&chatWindowOpen119(returning99.activity,Date.now())"));
 assert.ok(app.includes('else {profileChatOrigin329.current=null;setScreen(detailsOrigin);}'));
});
