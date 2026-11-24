import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ChatDraftStore} from '../chatDrafts.ts';

const a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const group='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const other='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
function fake(){
 const data=new Map();
 return {data,async getItemAsync(key){return data.get(key)??null;},
   async setItemAsync(key,value){data.set(key,value);},
   async deleteItemAsync(key){data.delete(key);}};
}
const source=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const storeCode=source('../chatDrafts.ts');
const hook=source('../useChatDraft.ts');
const chat=source('../ChatScreen.tsx');
const dm=source('../DirectChatPanel.tsx');

test('v252 confirmed POST clears a saved draft after original screen closes',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Message A');
 const ticket=vault.captureSend252(a,'group',group,'Message A');
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(await vault.load(a,'group',group),'');
});

test('v252 newer identical text cannot be deleted by an older Send ACK',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'private',b,'Hello');
 const A=vault.captureSend252(a,'private',b,'Hello');
 await vault.save(a,'private',b,'Hello'); // new intent, same characters
 assert.equal(await vault.confirmSent252(A),false);
 assert.equal(await vault.load(a,'private',b),'Hello');
});

test('v252 later different edit is retained after stale ACK',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Old');
 const first=vault.captureSend252(a,'group',group,'Old');
 await vault.save(a,'group',group,'Updated Reply');
 assert.equal(await vault.confirmSent252(first),false);
 assert.equal(await vault.load(a,'group',group),'Updated Reply');
});

test('v252 a confirmed group send never clears an unrelated private thread',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Group');
 await vault.save(a,'private',b,'Private');
 const ticket=vault.captureSend252(a,'group',group,'Group');
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(await vault.load(a,'group',group),'');
 assert.equal(await vault.load(a,'private',b),'Private');
});

test('v252 another account cannot have its draft removed',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Same');
 await vault.save(b,'group',group,'Same');
 const ticket=vault.captureSend252(a,'group',group,'Same');
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(await vault.load(b,'group',group),'Same');
});

test('v252 a queued original SecureStore save completes before confirmed clear',async()=>{
 let releaseSave=()=>{};
 const gate=new Promise(resolve=>{releaseSave=resolve;});
 const storage=fake(),original=storage.setItemAsync;
 storage.setItemAsync=async(key,value)=>{await gate;await original(key,value);};
 const vault=new ChatDraftStore(storage);
 const saving=vault.save(a,'private',b,'Slow write');
 const ticket=vault.captureSend252(a,'private',b,'Slow write');
 const ack=vault.confirmSent252(ticket);
 releaseSave();
 await saving;
 assert.equal(await ack,true);
 assert.equal(await vault.load(a,'private',b),'');
});

test('v252 a queued newer write beats an ACK even if write has the same text',async()=>{
 let releaseRead=()=>{};
 const gate=new Promise(resolve=>{releaseRead=resolve;});
 let observedRead=()=>{};
 const readStarted=new Promise(resolve=>{observedRead=resolve;});
 const storage=fake();
 const original=storage.getItemAsync;
 storage.getItemAsync=async(key)=>{observedRead();await gate;return original(key);};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',group,'Hello');
 const ticket=vault.captureSend252(a,'group',group,'Hello');
 const pending=vault.confirmSent252(ticket);
 await readStarted;
 const newer=vault.save(a,'group',group,'Hello');
 releaseRead();
 assert.equal(await pending,false);
 await newer;
 assert.equal(await vault.load(a,'group',group),'Hello');
});

test('v252 clearing emits one content-free notification to a live reopened editor',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Private text');
 const ticket=vault.captureSend252(a,'group',group,'Private text');
 let notifications=0,params=null;
 const stop=vault.subscribeConfirmedClear252(a,'group',group,(...args)=>{
  params=args;notifications+=1;
 });
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(notifications,1);
 assert.deepEqual(params,[]);
 stop();
});

test('v252 observers that unmounted are never called',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'private',b,'Sent');
 const ticket=vault.captureSend252(a,'private',b,'Sent');
 let notifications=0;
 const stop=vault.subscribeConfirmedClear252(a,'private',b,()=>notifications++);
 stop();
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(notifications,0);
});

test('v252 observers for another account and chat receive no notification',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Sent');
 const ticket=vault.captureSend252(a,'group',group,'Sent');
 let otherNotifications=0;
 vault.subscribeConfirmedClear252(a,'group',other,()=>otherNotifications++);
 vault.subscribeConfirmedClear252(b,'group',group,()=>otherNotifications++);
 assert.equal(await vault.confirmSent252(ticket),true);
 assert.equal(otherNotifications,0);
});

test('v252 failed storage deletion never claims success or emits clear',async()=>{
 const storage=fake();
 storage.deleteItemAsync=async()=>{throw new Error('secure storage unavailable');};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',group,'Text');
 const ticket=vault.captureSend252(a,'group',group,'Text');
 let count=0;
 vault.subscribeConfirmedClear252(a,'group',group,()=>count++);
 await assert.rejects(vault.confirmSent252(ticket),/secure storage unavailable/);
 assert.equal(count,0);
 assert.equal(await vault.load(a,'group',group),'Text');
});

test('v252 wrong raw submitted to server cannot erase a different saved draft',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Preserved raw with spaces ');
 const ticket=vault.captureSend252(a,'group',group,'Preserved raw with spaces');
 assert.equal(await vault.confirmSent252(ticket),false);
 assert.equal(await vault.load(a,'group',group),'Preserved raw with spaces ');
});

test('v252 already acknowledged ticket cannot delete a newer saved draft',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'group',group,'Original');
 const ticket=vault.captureSend252(a,'group',group,'Original');
 assert.equal(await vault.confirmSent252(ticket),true);
 await vault.save(a,'group',group,'New');
 assert.equal(await vault.confirmSent252(ticket),false);
 assert.equal(await vault.load(a,'group',group),'New');
});

test('v252 an identical second network ACK cannot clear twice',async()=>{
 const vault=new ChatDraftStore(fake());
 await vault.save(a,'private',b,'Sent');
 const ticket=vault.captureSend252(a,'private',b,'Sent');
 const outcomes=await Promise.all([
  vault.confirmSent252(ticket),vault.confirmSent252(ticket)
 ]);
 assert.deepEqual(outcomes.sort(),[false,true]);
 assert.equal(await vault.load(a,'private',b),'');
});

test('v252 malformed tickets fail closed with no storage access',async()=>{
 const vault=new ChatDraftStore(fake());
 for(const ticket of [null,undefined,{}, {key:'bad',raw:'Hi',version:0},
  {key:'activitymap_draft_v1_fake',raw:'',version:0},
  {key:'activitymap_draft_v1_fake',raw:'Hi',version:-1},
  {key:'activitymap_draft_v1_fake',raw:'Hi',version:NaN}]){
  assert.equal(await vault.confirmSent252(ticket),false);
 }
});


test('v253 another identical draft typed DURING slow SecureStore delete wins',async()=>{
 const storage=fake(),oldDelete=storage.deleteItemAsync;
 let release=()=>{},entered=()=>{};
 const started=new Promise(resolve=>{entered=resolve;});
 const gate=new Promise(resolve=>{release=resolve;});
 storage.deleteItemAsync=async key=>{entered();await gate;await oldDelete(key);};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',group,'Hello again');
 const first=vault.captureSend252(a,'group',group,'Hello again');
 const ack=vault.confirmSent252(first);
 await started;
 const newer=vault.save(a,'group',group,'Hello again');
 release();
 assert.equal(await ack,false);
 await newer;
 assert.equal(await vault.load(a,'group',group),'Hello again');
});

test('v253 no false editor clear after a newer draft interrupts secure deletion',async()=>{
 const storage=fake(),oldDelete=storage.deleteItemAsync;
 let release=()=>{},entered=()=>{};
 const started=new Promise(resolve=>{entered=resolve;});
 const gate=new Promise(resolve=>{release=resolve;});
 storage.deleteItemAsync=async key=>{entered();await gate;await oldDelete(key);};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'private',b,'Original');
 const first=vault.captureSend252(a,'private',b,'Original');
 let notified=0;
 vault.subscribeConfirmedClear252(a,'private',b,()=>notified++);
 const ack=vault.confirmSent252(first);
 await started;
 const newer=vault.save(a,'private',b,'Edited');
 release();
 assert.equal(await ack,false);
 await newer;
 assert.equal(notified,0);
 assert.equal(await vault.load(a,'private',b),'Edited');
});

test('v253 per-key queue never blocks a different account during slow deletion',async()=>{
 const storage=fake(),oldDelete=storage.deleteItemAsync;
 let release=()=>{},entered=()=>{};
 const started=new Promise(resolve=>{entered=resolve;});
 const gate=new Promise(resolve=>{release=resolve;});
 storage.deleteItemAsync=async key=>{entered();await gate;await oldDelete(key);};
 const vault=new ChatDraftStore(storage);
 await vault.save(a,'group',group,'Old account A');
 const first=vault.captureSend252(a,'group',group,'Old account A');
 const ack=vault.confirmSent252(first);
 await started;
 await vault.save(b,'group',group,'Account B remains writable');
 release();
 assert.equal(await ack,true);
 assert.equal(await vault.load(b,'group',group),'Account B remains writable');
});

test('v252 mount listener prevents stale hydration from resurrecting confirmed text',()=>{
 assert.ok(hook.includes('return drafts.subscribeConfirmedClear252(accountId,kind,threadId,()=>{'));
 assert.ok(hook.includes('touched.current={scope,dirty:true};'));
 assert.ok(hook.includes("setLocalDraft({scope,revision:editorRevision249,value:''});"));
 assert.ok(hook.includes('if(!editorCurrent249())return;'));
});

test('v252 group captures its own raw draft before dispatch, ACK before UI owner check',()=>{
 const send=chat.slice(chat.indexOf('function sendSelectedReply()'),chat.indexOf('async function reactToMessage('));
 assert.ok(send.includes("captureSend252(userId,'group',activityId,submittedDraft243)"));
 assert.ok(send.indexOf('captureSend252(')<send.indexOf('dispatchGroupSend204('));
 assert.ok(send.indexOf('confirmSent252(draftTicket252)')<
   send.indexOf('if(!currentGroupSend202(startedRevision202,sendOwner202.current))return;',send.indexOf('dispatchGroupSend204(')));
 assert.ok(send.includes('if (!saved || !saved.id) throw'));
});

test('v252 private captures its original draft before POST, ACK before old owner guard',()=>{
 const send=dm.slice(dm.indexOf('async function send(){'),dm.indexOf('async function editOwnMessage(){'));
 assert.ok(send.includes("userId,'private',peerId,submittedDraft130"));
 assert.ok(send.indexOf('captureSend252(')<send.indexOf('await api<DirectMessage>('));
 assert.ok(send.indexOf('confirmSent252(draftTicket252)')<
   send.indexOf('if(current!==instance.current||latestDirectScope167.current!==directScope156||'));
 assert.ok(send.includes('if(!validDirectMessage(saved))throw'));
});

test('v252 no unauthenticated write, automatic retry, plaintext or network sync added',()=>{
 assert.ok(storeCode.includes('private pending=new Map<string,Promise<void>>();'));
 assert.ok(storeCode.includes('new Map<string,number>()'));
 assert.ok(!storeCode.includes('fetch('));
 assert.ok(!storeCode.includes('AsyncStorage'));
 assert.ok(!storeCode.includes('setTimeout('));
});

test('v252 edited shared store and React components preserve TS syntax',()=>{
 for(const [name,body,kind] of [
  ['chatDrafts.ts',storeCode,ts.ScriptKind.TS],
  ['useChatDraft.ts',hook,ts.ScriptKind.TS],
  ['ChatScreen.tsx',chat,ts.ScriptKind.TSX],
  ['DirectChatPanel.tsx',dm,ts.ScriptKind.TSX],
 ]){
  const ast=ts.createSourceFile(name,body,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(ast.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
