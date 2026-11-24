import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {canReturnToGroupComposer265} from '../groupComposerReturn265.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../groupComposerReturn265.ts');
const chat=read('../ChatScreen.tsx');
const ticket={scope:'event-a|user-a',revision:7,originalId:'message-1'};
const valid=()=>canReturnToGroupComposer265(ticket,'event-a|user-a',7,'message-1',true,true);

test('v265 current foreground writable group and original can return to draft',()=>{
 assert.equal(valid(),true);
});
test('v265 account switch invalidates old Return-to-writing ticket',()=>{
 assert.equal(canReturnToGroupComposer265(ticket,'event-a|user-b',7,'message-1',true,true),false);
});
test('v265 event switch invalidates old Return-to-writing ticket',()=>{
 assert.equal(canReturnToGroupComposer265(ticket,'event-b|user-a',7,'message-1',true,true),false);
});
test('v265 A -> B -> A must not resurrect previous epoch ticket',()=>{
 assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,9,'message-1',true,true),false);
});
test('v265 changing reply original invalidates old Return-to-writing ticket',()=>{
 assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,7,'message-2',true,true),false);
});
test('v265 removed or unavailable original invalidates return action',()=>{
 for(const id of ['',null,undefined]){
  assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,7,id,true,true),false);
 }
});
test('v265 background and read-only states prevent stale composer access',()=>{
 assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,7,'message-1',false,true),false);
 assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,7,'message-1',true,false),false);
});
test('v265 malformed ticket, revision and scope are rejected',()=>{
 assert.equal(canReturnToGroupComposer265(null,ticket.scope,7,'message-1',true,true),false);
 assert.equal(canReturnToGroupComposer265(ticket,'',7,'message-1',true,true),false);
 for(const rev of [-1,1.2,NaN,Infinity])
  assert.equal(canReturnToGroupComposer265(ticket,ticket.scope,rev,'message-1',true,true),false);
});
test('v265 pure guard neither changes its ticket nor requires token or message text',()=>{
 const input=Object.freeze({...ticket});
 assert.equal(canReturnToGroupComposer265(input,ticket.scope,7,'message-1',true,true),true);
 assert.deepEqual(input,ticket);
 for(const forbidden of ['fetch(', 'api(', 'SecureStore', 'AsyncStorage',
   'authToken', 'bearer', 'message.content', 'setDraft(', 'onSend('])
  assert.ok(!helper.includes(forbidden),forbidden);
});
test('v265 group screen registers scoped navigation with original message ID only',()=>{
 assert.ok(chat.includes('const [composerReturn265,setComposerReturn265]=useState<GroupComposerReturn265|null>(null);'));
 assert.ok(chat.includes("const composerReturnScope265=(activityId??'')+'|'+(userId??'');"));
 assert.ok(chat.includes('scope:composerReturnScope265,revision:replyRevision217,originalId:original'));
 assert.ok(chat.includes('const canReturnComposer265=canReturnToGroupComposer265('));
});
test('v265 banner distinguishes Back to writing from existing Back to reply',()=>{
 assert.ok(chat.includes('↩ Back to writing'));
 assert.ok(chat.includes('↩ Back to reply'));
 assert.ok(chat.includes('onPress={returnToGroupComposer265}'));
 assert.ok(chat.includes('accessibilityLabel="Back to group message draft"'));
 assert.ok(chat.includes('accessibilityHint="Returns to your unsent reply without sending it"'));
 assert.ok(chat.includes('accessibilityLabel="Dismiss group composer navigation"'));
});
test('v265 returning to composer rechecks current epoch then goes to Latest and focuses input',()=>{
 const start=chat.indexOf('  function returnToGroupComposer265(){');
 const end=chat.indexOf('  function jumpToGroupDay141(',start);
 const body=chat.slice(start,end);
 assert.ok(start>0&&end>start);
 assert.ok(body.includes('currentGroupSend202(replyRevision217,sendOwner202.current)'));
 assert.ok(body.includes('currentGroupSend202(replyMutationRevision217,mutationOwner207.current)'));
 assert.ok(body.includes('groupComposerOriginal264(replyTo,messages,visibleMessages,isForeground)'));
 assert.ok(body.includes('setComposerReturn265(null)'));
 assert.ok(body.includes('jumpToLatest()'));
 assert.ok(body.includes('replyComposerRef183.current?.focus()'));
 for(const bad of ['onSend(', 'onDraftChange(', 'setReplyTo(null)', 'setOutbox(', 'setDraft('])
  assert.ok(!body.includes(bad),bad);
});
test('v265 switching groups, going background, changing Reply or choosing another jump clears banner',()=>{
 assert.ok(chat.includes('setComposerReturn265(null);\n    setReplySelection217('));
 assert.ok(chat.includes('if(!isForeground)setComposerReturn265(null);'));
 assert.ok(chat.includes('setComposerReturn265(null);\n    setReplyJourney127({sourceId:link.sourceId'));
 assert.ok(chat.includes('setComposerReturn265(null);\n    cancelGroupSearchJump145();'));
 assert.ok(chat.includes('setComposerReturn265(null);\n    setReplyHighlightId127(dayId);'));
});
test('v265 invalid or unavailable reply hides the Back-to-writing banner without clearing draft',()=>{
 assert.ok(chat.includes('!canReturnReply127&&canReturnComposer265&&<View'));
 assert.ok(chat.includes('composerOriginal264,isForeground,chat.status==='));
 assert.ok(chat.includes('const replyUnavailable200=replyState200.status==='));
 assert.ok(chat.includes("replyUnavailable200&&styles.replyUnavailable200"));
});
test('v265 source and full group screen parse without TypeScript syntax diagnostics',()=>{
 for(const [file,code,kind] of [
  ['groupComposerReturn265.ts',helper,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
    ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
