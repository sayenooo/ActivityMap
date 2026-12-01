import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {joinedChatDenied118,nextJoinedChatRefresh118,safeJoinedChat118} from '../joinedChatResilience118.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const panel=read('../JoinedChatPanel.tsx');
const chatScreen=read('../ChatScreen.tsx');

test('v118 verified healthy chat polls every two seconds after previous request settles',()=>{
 assert.equal(nextJoinedChatRefresh118(0),2000);
});
test('v118 outages slow calls rather than hammering Render repeatedly',()=>{
 assert.deepEqual([1,2,3,4,5,10].map(n=>nextJoinedChatRefresh118(n)),
 [6000,12000,24000,30000,30000,30000]);
});
test('v118 a confirmed access denial stops rapid polling',()=>{
 for(const n of [0,1,2,3]) assert.equal(nextJoinedChatRefresh118(n,true),30000);
});
test('v118 invalid failure counters cannot create unbounded timers',()=>{
 for(const count of [-1,Number.NaN,Number.POSITIVE_INFINITY,1.5,null,undefined,'4']){
  assert.equal(nextJoinedChatRefresh118(count),2000);
 }
});
test('v118 account unauthorized statuses invalidate private chat, never a plain 503',()=>{
 for(const code of [401,403,404,410])
  assert.equal(joinedChatDenied118({status:code,message:'hidden'}),true);
 for(const code of [400,409,422,429,500,503,504])
  assert.equal(joinedChatDenied118({status:code,message:'hidden'}),false);
 assert.equal(joinedChatDenied118(new Error('Please sign in again.')),true);
 assert.equal(joinedChatDenied118(new Error('Cannot connect to ActivityMap.')),false);
 assert.equal(joinedChatDenied118(null),false);
});
test('v118 stale verified ACTIVE status becomes visibly read-only but keeps its history pointer',()=>{
 const chat={chat_id:'private-id',status:'ACTIVE',notice:null,closes_at:'2026-11-24T11:00:00Z'};
 const degraded=safeJoinedChat118(chat,false);
 assert.ok(degraded!==chat);
 assert.equal(degraded?.status,'READ_ONLY');
 assert.match(degraded?.notice??'',/paused until chat access is verified/);
 assert.equal(degraded?.chat_id,chat.chat_id);
 assert.equal(degraded?.closes_at,chat.closes_at);
 assert.equal(chat.status,'ACTIVE','original server data remains untouched');
});
test('v118 valid ACTIVE and legitimate READ_ONLY statuses are not replaced',()=>{
 const active={status:'ACTIVE',notice:null};
 const closed={status:'READ_ONLY',notice:'Event is over'};
 assert.equal(safeJoinedChat118(active,true),active);
 assert.equal(safeJoinedChat118(closed,false),closed);
 assert.equal(safeJoinedChat118(null,false),null);
});
test('v118 join-to-chat request waits for TWO authenticated verified responses',()=>{
 const start=panel.indexOf('    async function refresh()');
 const end=panel.indexOf('    void refresh();',start);
 assert.ok(start>=0&&end>start);
 const source=panel.slice(start,end);
 assert.ok(source.includes('Promise.all(['));
 assert.ok(source.includes('request<ChatAccess>(`/activities/${activity.id}/chat-access`, token)'));
 assert.ok(source.includes('request<ChatMessage[]>(`/activities/${activity.id}/messages`, token)'));
 assert.ok(source.includes("!['ACTIVE', 'READ_ONLY'].includes(access.status)"));
 assert.ok(source.includes('!Array.isArray(rows)'));
 assert.ok(source.includes('setChat(access)'));
 assert.ok(source.includes('applyHistoryRead221(ticket221,rows)'));
 assert.ok(source.includes('setError(\'\')'));
});
test('v118 known unauthorized access removes old private messages, not merely a badge',()=>{
 const error=panel.slice(panel.indexOf('      } catch (reason) {'),panel.indexOf('      } finally {'));
 assert.ok(error.includes('joinedChatDenied118(reason)'));
 assert.ok(error.includes('setChat(null)'));
 assert.ok(error.includes('setMessages([])'));
 assert.ok(error.includes('setError(\'Chat is unavailable.'));
 assert.ok(!error.includes('request('));
});
test('v118 temporary errors preserve previously verified history but disable composer',()=>{
 assert.ok(panel.includes('safeJoinedChat118(chat, !error && !loading && isForeground)'));
 assert.ok(panel.includes('chat={verifiedChat118}'));
 assert.ok(panel.includes('if(!text||!joinedWritesVerified230())'));
 assert.ok(panel.includes("if(!joinedWritesVerified230())throw Error('Chat is not writable.');"));
 assert.ok(panel.includes('canWriteJoinedChat230({'));
 assert.ok(chatScreen.includes("const writable = chat.status === 'ACTIVE';"));
 assert.ok(panel.includes('Messages are temporarily read-only.'));
});
test('v118 successful refresh clears stale error and restores fast scheduled polling',()=>{
 const start=panel.indexOf('    async function refresh()');
 const end=panel.indexOf('    void refresh();',start);
 const refresh=panel.slice(start,end);
 for(const token of ["setError('')","consecutiveFailures118 = 0","accessDenied118 = false","nextJoinedChatRefresh118(consecutiveFailures118, accessDenied118)"])
  assert.ok(refresh.includes(token),token);
});
test('v118 no overlapping refresh timers and stale account updates are ignored',()=>{
 assert.ok(!panel.includes('setInterval('));
 assert.ok(panel.includes('timer118 = setTimeout(() => { void refresh(); }'));
 assert.ok(panel.includes('if (timer118) clearTimeout(timer118)'));
 assert.ok(panel.includes('if (!active || !currentWindow309()) return;'));
 assert.ok(panel.includes('}, [activity.id, activity.start_at, activity.end_at, activity.status, userId, token, isForeground, request, retryRequest118, windowOpen309]);'));
});
test('v118 degraded chat exposes accessible immediate recovery without auto-sending',()=>{
 assert.ok(panel.includes('const [retryRequest118, setRetryRequest118] = useState(0);'));
 assert.ok(panel.includes('accessibilityLabel="Retry chat connection"'));
 assert.ok(panel.includes('setRetryRequest118(value => value + 1)'));
 assert.ok(panel.includes('disabled={loading}'));
 assert.ok(panel.includes('>Retry now</Text>'));
 assert.ok(panel.includes('minHeight: 44'));
 assert.ok(!panel.includes('setInterval('));
});

test('v118 no silent API migration or private data stored in retry helper',()=>{
 const source=read('../joinedChatResilience118.ts');
 assert.ok(!source.includes('fetch('));
 assert.ok(!source.includes('localStorage'));
 assert.ok(!source.includes('SecureStore'));
 assert.ok(!source.includes('Authorization'));
 assert.ok(!source.includes('process.env.'));
 for(const [name,body] of [['JoinedChatPanel.tsx',panel],['joinedChatResilience118.ts',source]]){
  const kind=name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS;
  const parsed=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(x=>ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
