import {test} from 'node:test';
import assert from 'node:assert/strict';
import {profileChatBack329} from '../profileNavigation329.ts';
const origin={accountId:'account-a',peerId:'friend-a'};
test('profile friend chat returns to profile for the matching account and peer',()=>{
 assert.equal(profileChatBack329(origin,'account-a','friend-a'),'profile');
});
test('inbox and different peer/account cannot inherit profile origin',()=>{
 for(const [route,account,peer] of [[null,'account-a','friend-a'],[origin,'account-b','friend-a'],[origin,'account-a','friend-b'],[origin,undefined,'friend-a'],[origin,'account-a',undefined],[{accountId:'a',peerId:'a'},'a','a']])
  assert.equal(profileChatBack329(route,account,peer),'chats');
});
