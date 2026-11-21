import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBio, validateBio, visibleMemberBio } from '../socialProfile.ts';

test('bio has an explicit 160-character limit and Unicode control guard',()=>{
  assert.equal(validateBio('hello'),null);
  assert.equal(validateBio('🌷'.repeat(160)),null);
  assert.equal(validateBio('A'.repeat(161)), 'About me must be 160 characters or fewer.');
  assert.equal(validateBio('hello\nworld'), 'About me cannot include control characters.');
  assert.equal(validateBio('hello\u200Bworld'), 'About me cannot include control characters.');
});

test('bio trimming does not create a nonempty introduction',()=>{
  assert.equal(normalizeBio('  I love hiking  '),'I love hiking');
  assert.equal(normalizeBio('   '),'');
  assert.equal(validateBio('  '),null);
});

test('a group member bio displays only a valid, explicitly returned value',()=>{
  assert.equal(visibleMemberBio({bio:'  Hi, I like chess!  '}),'Hi, I like chess!');
  assert.equal(visibleMemberBio({bio:null}),null);
  assert.equal(visibleMemberBio(undefined),null);
  assert.equal(visibleMemberBio({bio:'A'.repeat(161)}),null);
  assert.equal(visibleMemberBio({bio:'no\nthanks'}),null);
  assert.equal(visibleMemberBio({bio:' '}),null);
});
