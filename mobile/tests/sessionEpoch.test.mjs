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
