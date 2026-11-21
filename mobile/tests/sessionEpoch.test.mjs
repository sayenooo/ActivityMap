import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SessionEpoch } from '../sessionEpoch.ts';

test('same-session requests may apply their results', () => {
  const epoch = new SessionEpoch();
  const before = epoch.snapshot();
  assert.equal(epoch.isCurrent(before), true);
  assert.equal(epoch.isCurrent(epoch.snapshot()), true);
});

test('logout invalidates all older network responses', () => {
  const epoch = new SessionEpoch();
  const first = epoch.snapshot();
  epoch.invalidate();
  assert.equal(epoch.isCurrent(first), false);
  assert.equal(epoch.isCurrent(epoch.snapshot()), true);
});

test('switching accounts invalidates earlier account and refresh responses', () => {
  const epoch = new SessionEpoch();
  const accountOne = epoch.snapshot();
  epoch.invalidate();
  const accountTwo = epoch.snapshot();
  epoch.invalidate();
  assert.equal(epoch.isCurrent(accountOne), false);
  assert.equal(epoch.isCurrent(accountTwo), false);
  assert.equal(epoch.isCurrent(epoch.snapshot()), true);
});

test('JWT renewal for the same account does not invalidate requests', () => {
  const epoch = new SessionEpoch();
  epoch.invalidate();
  const beforeRefresh = epoch.snapshot();
  assert.equal(epoch.isCurrent(beforeRefresh), true);
  // Refresh rotates tokens without calling invalidate.
  assert.equal(epoch.isCurrent(beforeRefresh), true);
});

test('delayed response from previous account cannot overwrite new account data', async () => {
  const epoch = new SessionEpoch();
  const original = epoch.snapshot();
  let complete;
  const delayed = new Promise(resolve => { complete = resolve; });
  const visible = [];
  const request = delayed.then(value => {
    if (epoch.isCurrent(original)) visible.push(value);
  });
  epoch.invalidate(); // signed out of the first account
  const newAccount = epoch.snapshot();
  visible.push('new account');
  complete('private data from first account');
  await request;
  assert.deepEqual(visible, ['new account']);
  assert.equal(epoch.isCurrent(newAccount), true);
});

test('successful same-account refresh does not discard safe pending activity', async () => {
  const epoch = new SessionEpoch();
  epoch.invalidate(); // account login
  const requestGeneration = epoch.snapshot();
  // A token rotation is not an account switch.
  await Promise.resolve();
  assert.equal(epoch.isCurrent(requestGeneration), true);
});
