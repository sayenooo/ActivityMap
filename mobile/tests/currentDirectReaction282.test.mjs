import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {currentDirectReaction282} from '../currentDirectReaction282.ts';

const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const helper=read('../currentDirectReaction282.ts');
const screen=read('../DirectChatPanel.tsx');
const scope='account|peer|token';
const message=(id='m1',options={})=>({
  id,sender_id:'author',sent_at:'2026-11-23T00:00:00Z',
  content:'hello',deleted_at:null,...options,
});
const target=(selected,rows,rendered=scope,committed=scope,foreground=true)=>
  currentDirectReaction282(selected,rows,rendered,committed,foreground);

test('v282 a fresh, visible server message permits a reaction',()=>{
  const old=message(),current=message();
  assert.strictEqual(target(old,[current]),current);
});
test('v282 accepts current reactions/content after a poll without using stale copy',()=>{
  const old=message();
  const updated=message('m1',{content:'updated',reactions:[{emoji:'❤️',count:1,mine:true}]});
  assert.strictEqual(target(old,[updated]),updated);
});
test('v282 rejects a deleted server message even when old swipe still has plaintext',()=>{
  assert.equal(target(message(),[message('m1',{deleted_at:'2026-11-23T00:01:00Z'})]),null);
});
test('v282 rejects evicted message without requesting additional history',()=>{
  assert.equal(target(message(),[message('m2')]),null);
  assert.equal(target(message(),[]),null);
});
test('v282 a different recipient or JWT cannot reuse a previous reaction chip',()=>{
  assert.equal(target(message(),[message()],scope,'account|peer2|token'),null);
  assert.equal(target(message(),[message()],scope,'account|peer|token2'),null);
});
test('v282 only foreground=true can dispatch a reaction',()=>{
  for(const value of [false,0,1,'true',null,{},[]])
    assert.equal(target(message(),[message()],scope,scope,value),null);
  assert.equal(currentDirectReaction282(message(),[message()],scope,scope,undefined),null);
});
test('v282 missing committed scopes fail closed',()=>{
  for(const value of ['',null,0,{},[]])
    assert.equal(target(message(),[message()],scope,value),null);
  assert.equal(currentDirectReaction282(message(),[message()],scope,undefined,true),null);
});
test('v282 missing rendered scopes fail closed',()=>{
  for(const value of ['',null,0,{},[]])
    assert.equal(target(message(),[message()],value,scope),null);
  assert.equal(currentDirectReaction282(message(),[message()],undefined,scope,true),null);
});
test('v282 a reused message id with a different author cannot receive stale reaction',()=>{
  assert.equal(target(message(),[message('m1',{sender_id:'impostor'})]),null);
});
test('v282 a reused message id with a different timestamp fails closed',()=>{
  assert.equal(target(message(),[message('m1',{sent_at:'2026-11-23T01:00:00Z'})]),null);
});
test('v282 duplicate ids in server history are ambiguous and must fail closed',()=>{
  assert.equal(target(message(),[message(),message()]),null);
});
test('v282 a unique target in the 100-message history is allowed',()=>{
  const rows=Array.from({length:100},(_,i)=>message('id-'+i));
  assert.strictEqual(target(message('id-99'),rows),rows[99]);
});
test('v282 over-limit snapshots are not accepted as valid loaded history',()=>{
  const rows=Array.from({length:101},(_,i)=>message('id-'+i));
  assert.equal(target(message('id-99'),rows),null);
});
test('v282 pending optimistic ids cannot send reactions',()=>{
  assert.equal(target(message('local-12'),[message('local-12')]),null);
});
test('v282 malformed selected ids, sender or timestamp are rejected',()=>{
  for(const selected of [null,undefined,{},[],
   message(''),message('m1',{sender_id:''}),
   message('m1',{sent_at:''}),message('m1',{sender_id:2}),
   message('m1',{sent_at:0})])
    assert.equal(target(selected,[message()]),null);
});
test('v282 malformed committed history cannot enable a POST',()=>{
  for(const rows of [null,undefined,{},'rows',false])
    assert.equal(target(message(),rows),null);
});
test('v282 helper has no network, storage or UI side effects',()=>{
  for(const banned of ['fetch(', 'api(', 'AsyncStorage','SecureStore','Clipboard.',
   'console.', 'setMessages(', 'setTimeout(', 'Alert.alert('])
    assert.ok(!helper.includes(banned),banned);
});
test('v282 a React commit owns the reaction rows and clears them on unmount',()=>{
  assert.ok(screen.includes('const committedReaction282=useRef<{scope:string;rows:DirectMessage[]}>({'));
  assert.ok(screen.includes('React.useLayoutEffect(()=>{'));
  assert.ok(screen.includes('committedReaction282.current={'));
  assert.ok(screen.includes('rows:canShowPrivateView276(renderScope276,directScope156,'));
  assert.ok(screen.includes("return()=>{committedReaction282.current={scope:'',rows:[]};};"));
});
test('v282 guard blocks old row BEFORE setting busy or sending POST',()=>{
  const from=screen.indexOf('async function reactToDirectMessage(message:DirectMessage,emoji:string)');
  const to=screen.indexOf('  // v150: stable chip callback',from);
  assert.ok(from>0&&to>from);
  const code=screen.slice(from,to);
  assert.ok(code.includes('const target282=currentDirectReaction282('));
  assert.ok(code.includes('message,committedReaction282.current.rows,directScope156,'));
  assert.ok(code.includes('latestDirectScope167.current!==directScope156'));
  assert.ok(code.indexOf('if(!target282||reactionLock.current||')<code.indexOf('reactionLock.current=true'));
  assert.ok(code.indexOf('reactionLock.current=true')<code.indexOf('await api<'));
  assert.ok(code.includes('message_id:target282.id,emoji'));
});
test('v282 response guard keeps deleted history and newly selected menus intact',()=>{
  const from=screen.indexOf('async function reactToDirectMessage(message:DirectMessage,emoji:string)');
  const to=screen.indexOf('  // v150: stable chip callback',from);
  const code=screen.slice(from,to);
  assert.ok(code.includes('if(current!==instance.current||'));
  assert.equal((code.match(/currentDirectReaction282\(/g)||[]).length,2);
  assert.ok(code.includes('row.sent_at===target282.sent_at&&!row.deleted_at'));
  assert.ok(code.includes('setSelectedMessage(selected=>selected?.id===target282.id?null:selected);'));
});
test('v282 fast heart and six emoji reactions keep existing entry points',()=>{
  assert.ok(screen.includes('const stableReactionPress150=useMemo(()=>'));
  assert.ok(screen.includes('reactToDirectMessage={stableReactionPress150}'));
  assert.ok(screen.includes('onPress={()=>void reactToDirectMessage(selectedMessage,emoji)}'));
  assert.ok(screen.includes("if(action?.scope===directScope156)void action.react(message,'❤️');"));
  assert.ok(screen.includes('reactionLock.current=false;'));
});
test('v282 helper and Direct TSX parse with no syntax diagnostics',()=>{
  for(const [name,source,kind] of [
    ['currentDirectReaction282.ts',helper,ts.ScriptKind.TS],
    ['DirectChatPanel.tsx',screen,ts.ScriptKind.TSX],
  ]){
    const parsed=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
    assert.deepEqual(parsed.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
  }
});
