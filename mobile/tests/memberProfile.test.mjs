import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memberAvatarInitial, verifiedMemberFromDirectory } from '../memberProfile.ts';

const rows = [
  {user_id:'member-1', display_name:'  Mia Rose  ', role:'Participant',
    email:'PRIVATE@example.com', phone:'0000', access_token:'SECRET'},
  {user_id:'organizer', display_name:'Organizer Lee', role:'Organizer'},
];

test('member profiles resolve only by verified member ID, not matching message names',()=>{
  assert.equal(verifiedMemberFromDirectory(rows,'absent'),null);
  assert.equal(verifiedMemberFromDirectory(rows,null),null);
  const match=verifiedMemberFromDirectory(rows,'member-1');
  assert.deepEqual(match,{user_id:'member-1',display_name:'Mia Rose',role:'Participant'});
  assert.equal('email' in match,false);
  assert.equal('phone' in match,false);
  assert.equal('access_token' in match,false);
});

test('verified member lookup retains authorized organizer/admin/participant roles only',()=>{
  assert.equal(verifiedMemberFromDirectory(rows,'organizer')?.role,'Organizer');
  assert.equal(verifiedMemberFromDirectory([
    {user_id:'assigned',display_name:'Assigned',role:'Admin'}], 'assigned')?.role,'Admin');
  assert.equal(verifiedMemberFromDirectory([
    {user_id:'fake',display_name:'Fake',role:'Superuser'}], 'fake'),null);
  assert.equal(verifiedMemberFromDirectory([
    {user_id:'empty',display_name:'   ',role:'Participant'}], 'empty'),null);
  assert.equal(verifiedMemberFromDirectory([
    {user_id:'broken',display_name:null,role:'Participant'}], 'broken'),null);
});

test('long names are limited to the server public-name contract',()=>{
  const name='Z'.repeat(140);
  const member=verifiedMemberFromDirectory([{user_id:'long',display_name:name,role:'Participant'}],'long');
  assert.equal(member?.display_name.length,80);
});

test('initials do not depend on personal photos or private account metadata',()=>{
  assert.equal(memberAvatarInitial('  mia  '),'M');
  assert.equal(memberAvatarInitial(''),'?');
  assert.equal(memberAvatarInitial('🙂 User'),'🙂');
});
