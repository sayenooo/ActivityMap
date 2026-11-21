import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {replyJump127,replyReturnIndex127} from '../replyNavigation127.ts';

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const group=read('../ChatScreen.tsx');
const direct=read('../DirectChatPanel.tsx');
const chrome132=read('../directMessageChrome132.ts');
const groupChrome136=read('../groupMessageChrome136.ts');
const helper=read('../replyNavigation127.ts');
const base=[
 {id:'a',content:'Original'},
 {id:'b',content:'Reply',reply_to_id:'a'},
 {id:'c',content:'Another reply',reply_to_id:'b'},
];
test('v127 resolves only a reply linked to a loaded message in the same thread',()=>{
 assert.deepEqual(replyJump127(base,'b'),{sourceId:'b',targetId:'a',targetIndex:0});
 assert.deepEqual(replyJump127(base,'c'),{sourceId:'c',targetId:'b',targetIndex:1});
 assert.equal(replyJump127(base,'a'),null);
});
test('v127 unavailable originals and unknown source IDs cannot be navigated',()=>{
 assert.equal(replyJump127([{id:'b',reply_to_id:'a'}],'b'),null);
 assert.equal(replyJump127(base,'z'),null);
 assert.equal(replyJump127([],'b'),null);
 assert.equal(replyJump127(base,''),null);
});
test('v127 deleted originals or deleted reply messages are never jump targets',()=>{
 assert.equal(replyJump127([{id:'a',deleted_at:'2026-01-01'},{id:'b',reply_to_id:'a'}],'b'),null);
 assert.equal(replyJump127([{id:'a'},{id:'b',deleted_at:'2026-01-01',reply_to_id:'a'}],'b'),null);
});
test('v127 excludes optimistic local IDs and self-referential fake replies',()=>{
 assert.equal(replyJump127([{id:'a'},{id:'local-9',reply_to_id:'a'}],'local-9'),null);
 assert.equal(replyJump127([{id:'local-9'},{id:'b',reply_to_id:'local-9'}],'b'),null);
 assert.equal(replyJump127([{id:'b',reply_to_id:'b'}],'b'),null);
});
test('v127 bounded list and malformed reply identifiers fail closed',()=>{
 assert.equal(replyJump127(Array.from({length:201},(_,i)=>({id:String(i),reply_to_id:'0'})),'1'),null);
 assert.equal(replyJump127([{id:'a'},{id:'b',reply_to_id:12}],'b'),null);
 assert.equal(replyJump127([{id:'a'},{id:'b',reply_to_id:'x'.repeat(129)}],'b'),null);
 assert.equal(replyJump127('broken','b'),null);
});
test('v127 back to reply returns exactly the original tapped quote, not a guessed item',()=>{
 const link=replyJump127(base,'b');
 assert.equal(replyReturnIndex127(base,link),1);
 assert.equal(replyReturnIndex127(base,replyJump127(base,'c')),2);
 assert.equal(replyReturnIndex127(base,null),null);
});
test('v127 return is invalidated when reply, original or thread changes',()=>{
 const link=replyJump127(base,'b');
 assert.equal(replyReturnIndex127([{id:'a'},{id:'b',reply_to_id:'other'}],link),null);
 assert.equal(replyReturnIndex127([{id:'a',deleted_at:'now'},{id:'b',reply_to_id:'a'}],link),null);
 assert.equal(replyReturnIndex127([{id:'a'},{id:'b',deleted_at:'now',reply_to_id:'a'}],link),null);
 assert.equal(replyReturnIndex127([{id:'a'}],link),null);
});
test('v127 group quote is an explicit accessible, independently tappable action',()=>{
 // v136 precomputes the original v127 verified reply plan once per visible history.
 assert.ok(group.includes('const replyPlan127=rowChrome136?.replyPlan??null;'));
 assert.ok(group.includes('const groupChrome136=useMemo(()=>groupMessageChrome136(visibleMessages),[visibleMessages]);'));
 assert.ok(groupChrome136.includes('const replyPlans=replyPlans143(messages);'));
 assert.ok(groupChrome136.includes('replyPlan:replyPlans[index]??null,'));
 assert.ok(group.includes("accessibilityLabel={replyPlan127?'Jump to replied group message':'Original group message unavailable'}"));
 assert.ok(group.includes('accessibilityState={{disabled:!replyPlan127}}'));
 assert.ok(group.includes('onPress={event=>{event.stopPropagation();jumpToReply127(item.id);}}'));
 assert.ok(group.includes('replyHighlightId127===item.id&&styles.replyTargetHighlight127'));
});
test('v127 group FlatList virtualized navigation retries only known loaded targets',()=>{
 assert.ok(group.includes('const link=replyJump127(visibleMessages,sourceId)'));
 assert.ok(group.includes('pending.scope!==photoScope124||pending.retries>=2'));
 assert.ok(group.includes('visibleMessages.some(item=>item.id===pending.id&&!item.deleted_at)'));
 assert.ok(group.includes('replyReturnIndex127(visibleMessages,activeReplyLink127)'));
 assert.ok(group.includes('nearBottom.current=false;'));
 assert.ok(group.includes('setTimeout(()=>{'));
});
test('v127 group back control, highlight timeout and identity cleanup are present',()=>{
 assert.ok(group.includes('accessibilityLabel="Back to replied group message"'));
 assert.ok(group.includes('accessibilityLabel="Dismiss reply navigation"'));
 assert.ok(group.includes('setReplyHighlightId127(link.targetId)'));
 assert.ok(group.includes('setReplyHighlightId127(sourceId)'));
 assert.ok(group.includes('setTimeout(()=>setReplyHighlightId127(null),2200)'));
 assert.ok(group.includes('},[activityId,userId,authToken]);'));
});
test('v127 DM quote now supports back navigation and destination highlighting',()=>{
 assert.ok(direct.includes('const replyPlan127=rowChrome132?.replyPlan??null'));
 assert.ok(chrome132.includes('const replyPlans=replyPlans143(messages);'));
 assert.ok(chrome132.includes('replyPlan:replyPlans[index]??null,'));
 assert.ok(direct.includes("accessibilityLabel={replyPlan127?'Jump to replied private message':'Original private message unavailable'}"));
 assert.ok(direct.includes('onPress={event=>{event.stopPropagation();jumpToPrivateReply127(message.id);}}'));
 assert.ok(direct.includes('replyHighlight127===message.id&&styles.replyTargetHighlight127'));
 assert.ok(direct.includes('accessibilityLabel="Back to replied private message"'));
 assert.ok(direct.includes('accessibilityLabel="Dismiss private reply navigation"'));
});
test('v127 DM only scrolls currently loaded messages and isolates private accounts',()=>{
 assert.ok(direct.includes('replyJump127(messages,sourceId)'));
 assert.ok(direct.includes('messages.some(row=>row.id===messageId&&!row.deleted_at)'));
 assert.ok(direct.includes('pendingReplyJump127.current===message.id'));
 assert.ok(direct.includes('replyReturnIndex127(messages,activeReplyLink127)'));
 assert.ok(direct.includes('},[peerId,userId,token]);'));
 assert.ok(direct.includes('setTimeout(()=>setReplyHighlight127(null),2200)'));
});
test('v127 no new network calls, message history fetches or cross-account persistence',()=>{
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('AsyncStorage'));
 assert.ok(!helper.includes('SecureStore'));
 assert.ok(!helper.includes('api('));
 assert.ok(group.includes('const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);'));
 assert.ok(direct.includes('const [replyTo,setReplyTo]=useState<DirectMessage|null>(null);'));
});
test('v127 helper and both edited screens parse as TypeScript/TSX',()=>{
 for(const [name,source,kind] of [
  ['replyNavigation127.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',group,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',direct,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
