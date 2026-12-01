import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {acceptedFriends291,searchAcceptedFriends291} from '../newDirectChooser291.ts';

const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const C='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const row=(id,name,status='friends')=>({
 user_id:id,display_name:name,status,updated_at:'2026-11-24T00:00:00Z',
});
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const chooser=read('../NewMessagePicker291.tsx');
const helper=read('../newDirectChooser291.ts');
const inbox=read('../UnifiedChatsPanel.tsx');
const app=read('../App.tsx');

test('v291 only accepted friends from the authenticated API can start new DMs',()=>{
 assert.deepEqual(acceptedFriends291([
   row(A,'Self'),row(B,'Mina'),row(C,'Pending','incoming'),
   row('dddddddd-dddd-4ddd-8ddd-dddddddddddd','Waiting','outgoing'),
 ],A),[row(B,'Mina')]);
});
test('v291 rejects malformed responses, invalid account and forged IDs',()=>{
 assert.equal(acceptedFriends291(null,A),null);
 assert.equal(acceptedFriends291({},A),null);
 assert.equal(acceptedFriends291([row(B,'Mina')],'bad-account'),null);
 assert.deepEqual(acceptedFriends291([row('fake','Oops'),
   row(B,'  '),{},null,row(C,'Sena')],A),[row(C,'Sena')]);
});
test('v291 conflicting duplicate friendships fail closed while identical rows deduplicate',()=>{
 assert.deepEqual(acceptedFriends291([
   row(B,'Mina'),row(B,'Mina','outgoing'),row(C,'Sena'),row(C,'Sena'),
 ],A),[row(C,'Sena')]);
 assert.deepEqual(acceptedFriends291([
   row(B,'Mina'),row(B,'Mina change'),row(C,'Sena'),
 ],A),[row(C,'Sena')]);
});
test('v291 filtering is local to accepted rows and preserves Unicode names',()=>{
 const rows=[row(B,'민지'),row(C,'AlEx')];
 assert.deepEqual(searchAcceptedFriends291(rows,'  alEX ').map(x=>x.user_id),[C]);
 assert.deepEqual(searchAcceptedFriends291(rows,'민').map(x=>x.user_id),[B]);
 assert.deepEqual(searchAcceptedFriends291(rows,'').map(x=>x.user_id),[B,C]);
 assert.deepEqual(searchAcceptedFriends291(rows,'absent'),[]);
 assert.equal(rows.length,2);
});
test('v291 does not add unauthenticated search, friend creation or automatic sends',()=>{
 assert.ok(helper.includes("row.status==='friends'"));
 assert.ok(helper.includes('ambiguous.add(raw.user_id)'));
 assert.ok(!helper.includes('fetch('));
 assert.ok(!helper.includes('sendMessage'));
 assert.ok(chooser.includes("api<unknown>('/me/friends',token)"));
 assert.ok(!chooser.includes('/search/users'));
 assert.ok(!chooser.includes('/direct-messages/'));
});
test('v291 chooser isolates async loads by auth session and checks rows at tap time',()=>{
 for(const value of [
   'const epoch=++generation.current',
   'if(generation.current!==epoch)return',
   'return()=>{generation.current++;};',
   'state.accountId===accountId&&state.token===token',
   "row.user_id===friend.user_id&&row.status==='friends'",
   'selected.current=true;',
   'onSelect({user_id:friend.user_id,display_name:friend.display_name})',
 ])assert.ok(chooser.includes(value),value);
});
test('v291 inbox New message opens the authorized picker and uses the existing Direct route',()=>{
 assert.ok(inbox.includes("accessibilityLabel=\"New private message\""));
 assert.ok(inbox.includes('NewMessagePicker291 accountId={accountId} token={authToken}'));
 assert.ok(inbox.includes('onSelect={peer=>{setNewMessageOpen291(false);onOpenPrivate(peer);}}'));
 assert.ok(inbox.includes('setNewMessageOpen291(false);},[accountId]'));
 assert.ok(app.includes('accountId={userId} authToken={token} groups={inboxRows} directs={directInboxRows}'));
 assert.ok(app.includes('onOpenPrivate={peer => {profileChatOrigin329.current=null;setDirectPeer(peer);}}'));
});
test('v291 keyboard, close and error retry controls remain accessible',()=>{
 for(const v of ['accessibilityLabel="Close new message picker"',
    'accessibilityLabel="Search accepted friends"',
    'accessibilityLabel="Retry loading friends"',
    'keyboardShouldPersistTaps="handled"',
    "status==='friends'",'selected.current'])
   assert.ok((chooser+helper).includes(v),v);
});
test('v291 helper and picker both parse with TypeScript',()=>{
 for(const [name,code,kind] of [
  ['newDirectChooser291.ts',helper,ts.ScriptKind.TS],
  ['NewMessagePicker291.tsx',chooser,ts.ScriptKind.TSX],
  ['UnifiedChatsPanel.tsx',inbox,ts.ScriptKind.TSX],
  ['App.tsx',app,ts.ScriptKind.TSX],
 ]){
  const parsed=ts.createSourceFile(name,code,ts.ScriptTarget.Latest,true,kind);
  assert.deepEqual(parsed.parseDiagnostics.map(d=>
   ts.flattenDiagnosticMessageText(d.messageText,' ')),[],name);
 }
});
