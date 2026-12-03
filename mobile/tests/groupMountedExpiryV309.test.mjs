import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chatWindowOpen119} from '../chatWindow119.ts';
import {beginGroupHistoryRead221,revokeGroupHistory223,canAcceptGroupHistory221} from '../groupHistoryClock221.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx'),joined=read('../JoinedChatPanel.tsx'),hook=read('../useGroupWindow309.ts');
const event={status:'ACTIVE',start_at:'2026-11-26T09:00:00Z',end_at:'2026-11-26T10:00:00Z'};
const end=Date.parse(event.end_at);

test('v309 scheduled expiry masks history, including offline elapsed time',()=>{
 assert.equal(chatWindowOpen119(event,end-1),true);
 assert.equal(chatWindowOpen119(event,end),false);
 assert.equal(chatWindowOpen119(event,end+60000),false);
 for(const status of ['CANCELLED','COMPLETED'])assert.equal(chatWindowOpen119({...event,status},end-1),false);
});

test('v309 revocation rejects a late history ticket even when the event ID remains the same',()=>{
 const initial={scope:'same',revision:0,lastStarted:0,lastApplied:0,writeBarrier:0};
 const {clock,ticket}=beginGroupHistoryRead221(initial);
 assert.equal(canAcceptGroupHistory221(clock,ticket),true);
 assert.equal(canAcceptGroupHistory221(revokeGroupHistory223(clock),ticket),false);
});

test('v309 both mounted chat paths mask private UI and clear rows on expiry',()=>{
 assert.ok(app.includes('chatOpen && selected && verifiedChat229 && token && groupWindowOpen309'));
 assert.ok(app.includes('setMessages([]);setChat(null);setChatOpen(false)'));
 assert.ok(joined.includes('if (!windowOpen309) return <View'));
 assert.ok(joined.indexOf('if (!windowOpen309) return <View')<joined.indexOf('if (verifiedChat118) {'));
 assert.ok(joined.includes('revokeHistory223();setChat(null);setMessages([])'));
});

test('v309 refresh and writes check actual current time, not a stale render clock',()=>{
 assert.ok(app.includes('if(!chatWindowOpen119(details,Date.now()))return;'));
 assert.ok(joined.includes('if(!currentWindow309())return false;'));
 assert.ok(joined.includes('if (!active || !currentWindow309()) return;'));
 assert.ok(joined.includes('if (active && currentWindow309() && currentGroupSend202'));
 assert.ok(hook.includes('Math.min(remaining,1000)'));
 assert.ok(hook.includes('return()=>clearTimeout(timer)'));
});
