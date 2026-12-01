import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {groupSaveLocked215,releaseGroupSave215} from '../groupSaveLock215.ts';
import {nextGroupSendOwner202,currentGroupSend202} from '../groupSendOwner202.ts';

const screen=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
const helper=readFileSync(new URL('../groupSaveLock215.ts',import.meta.url),'utf8');
const save=screen.slice(screen.indexOf('const groupSaveLock215='),
  screen.indexOf('const [editingMessage',screen.indexOf('const groupSaveLock215=')));

test('v215 first Save tap is available',()=>{
 assert.equal(groupSaveLocked215({revision:-1,messageId:null},0),false);
});
test('v215 second same-frame Save tap is synchronously locked',()=>{
 assert.equal(groupSaveLocked215({revision:2,messageId:'msg'},2),true);
});
test('v215 a previous group Save does not disable the new group',()=>{
 assert.equal(groupSaveLocked215({revision:2,messageId:'msg'},3),false);
});
test('v215 an old A response cannot unlock B or a revisited A',()=>{
 const fresh={revision:4,messageId:'new'};
 assert.strictEqual(releaseGroupSave215(fresh,2,'old'),fresh);
 assert.ok(groupSaveLocked215(fresh,4));
});
test('v215 even same revision with wrong message cannot release a lock',()=>{
 const fresh={revision:4,messageId:'new'};
 assert.strictEqual(releaseGroupSave215(fresh,4,'old'),fresh);
});
test('v215 exact owner completion releases its own lock',()=>{
 assert.deepEqual(releaseGroupSave215({revision:4,messageId:'new'},4,'new'),
   {revision:4,messageId:null});
});
test('v215 epoch changes expire former group, account, token and foreground',()=>{
 const a={scope:'A|user|jwt|foreground',revision:0};
 const b=nextGroupSendOwner202(a,'B|user|jwt|foreground');
 const back=nextGroupSendOwner202(b,a.scope);
 for(const scopeOwner of [b,back,
   nextGroupSendOwner202(a,'A|other|jwt|foreground'),
   nextGroupSendOwner202(a,'A|user|newjwt|foreground'),
   nextGroupSendOwner202(a,'A|user|jwt|background')])
   assert.equal(currentGroupSend202(a.revision,scopeOwner),false);
});
test('v215 request lock is acquired before server POST',()=>{
 const acquire=save.indexOf('groupSaveLock215.current={revision:revision208,messageId:canonical285.id};');
 const network=save.indexOf('const result=await api<');
 assert.ok(acquire>=0&&network>acquire);
 assert.ok(save.includes('setGroupSaveState215(groupSaveLock215.current);'));
});
test('v215 old event handler cannot submit Save after group navigation',()=>{
 assert.ok(save.includes('mutationOwner207.current.scope!==mutationScope207'));
 assert.ok(save.includes('const canonical285=resolveGroupMenuAction285(message);'));
 assert.match(save,/currentGroupMenuAction285\(\s*message,committedMenu285\.current,mutationScope207,\s*menuRevision218,menuTicket285,isForeground\)/);
 assert.ok(save.includes('groupSaveLocked215(groupSaveLock215.current,mutationOwner207.current.revision)'));
 assert.ok(save.includes('!canonical285||!activityId||!authToken||!copyableMessage(canonical285)'));
});
test('v215 old completions cannot change current alerts or saving indicator',()=>{
 assert.match(save,/if\(!currentGroupSend202\(revision208,mutationOwner207\.current\)\|\|\s*committedMenu285\.current\.ticket!==ticket285\)return;/);
 assert.ok(save.includes('groupSaveLock215.current=releaseGroupSave215('));
 assert.ok(save.includes('setGroupSaveState215(null);'));
 assert.ok(!save.includes('setSavingMessageId('));
});
test('v215 spinner is masked during render, not in a late effect',()=>{
 assert.ok(save.includes('groupSaveState215?.revision===mutationOwner207.current.revision'));
 assert.ok(screen.includes('disabled={savingMessageId===actionMessage.id}'));
 assert.ok(screen.includes("savingMessageId===actionMessage.id?'Saving…':'☆ Save message'"));
});
test('v215 only original authenticated, confirmed Save endpoint remains',()=>{
 assert.equal(save.split('await api<').length-1,1);
 assert.ok(save.includes("'/me/saved-messages/group'"));
 assert.ok(save.includes("authToken,'POST',{activity_id:activityId,message_id:canonical285.id}"));
 assert.ok(save.includes("if(!result?.id)throw Error('Save was not confirmed.');"));
});
test('v215 pure helper contains no network, storage, timers, secrets',()=>{
 for(const word of ['fetch(','api(','AsyncStorage','SecureStore','service_role','setTimeout('])
   assert.ok(!helper.includes(word),word);
});
test('v215 helper and entire group screen have valid TS/TSX syntax',()=>{
 for(const [name,source,kind] of [
   ['groupSaveLock215.ts',helper,ts.ScriptKind.TS],
   ['ChatScreen.tsx',screen,ts.ScriptKind.TSX],
 ]){
   const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,kind);
   assert.deepEqual(ast.parseDiagnostics.map(x=>
     ts.flattenDiagnosticMessageText(x.messageText,' ')),[],name);
 }
});
