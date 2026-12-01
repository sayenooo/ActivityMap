import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SessionVault } from '../sessionVault.ts';

function memoryStore(initial = null) {
  let saved = initial;
  return {
    getItemAsync: async () => saved,
    setItemAsync: async (_, value) => { saved = value; },
    deleteItemAsync: async () => { saved = null; },
    peek: () => saved,
  };
}
const a = { email: 'a@example.com', refreshToken: 'refresh-' + 'a'.repeat(40) };
const b = { email: 'b@example.com', refreshToken: 'refresh-' + 'b'.repeat(40) };

test('persist only email and refresh token in secure storage adapter', async () => {
  const store = memoryStore();
  const vault = new SessionVault(store);
  await vault.remember(a);
  assert.deepEqual(await vault.load(), a);
  assert.deepEqual(Object.keys(JSON.parse(store.peek())).sort(), ['email', 'refreshToken']);
  assert.ok(!store.peek().includes('access_token'));
});

test('sign-out removes stored refresh credential', async () => {
  const store = memoryStore();
  const vault = new SessionVault(store);
  await vault.remember(a);
  await vault.clear();
  assert.equal(await vault.load(), null);
  assert.equal(store.peek(), null);
});

test('overlapping login storage and logout cannot resurrect old sessions', async () => {
  let resolveWrite;
  let value = null;
  const store = {
    getItemAsync: async () => value,
    setItemAsync: async (_, next) => {
      await new Promise(resolve => { resolveWrite = resolve; });
      value = next;
    },
    deleteItemAsync: async () => { value = null; },
  };
  const vault = new SessionVault(store);
  const write = vault.remember(a);
  const clear = vault.clear();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(typeof resolveWrite, 'function');
  resolveWrite();
  await Promise.all([write, clear]);
  assert.equal(value, null);
  assert.equal(await vault.load(), null);
});

test('a fresh session after logout replaces the old session', async () => {
  const store = memoryStore();
  const vault = new SessionVault(store);
  const first = vault.remember(a);
  const out = vault.clear();
  const next = vault.remember(b);
  await Promise.all([first, out, next]);
  assert.deepEqual(await vault.load(), b);
});

test('invalid JSON, malformed tokens, and wrong shapes are cleared safely', async () => {
  for (const bad of ['{broken', JSON.stringify({token: 'abc'}), JSON.stringify({
    email: 'a@example.com', refreshToken: 'invalid token',
  })]) {
    const store = memoryStore(bad);
    assert.equal(await new SessionVault(store).load(), null);
    assert.equal(store.peek(), null);
  }
});

test('storage errors propagate to UI while future storage work can succeed', async () => {
  let fail = true;
  let saved = null;
  const store = {
    getItemAsync: async () => saved,
    setItemAsync: async (_, val) => {
      if (fail) throw new Error('device keychain unavailable');
      saved = val;
    },
    deleteItemAsync: async () => { saved = null; },
  };
  const vault = new SessionVault(store);
  await assert.rejects(() => vault.remember(a), /keychain unavailable/);
  fail = false;
  await vault.remember(b);
  assert.deepEqual(await vault.load(), b);
});

test('provider 12-character refresh token survives secure storage reload', async () => {
  const store = memoryStore();
  const account = {email:'test@example.com',refreshToken:'abc123def456'};
  await new SessionVault(store).remember(account);
  assert.deepEqual(await new SessionVault(store).load(),account);
  await assert.rejects(new SessionVault(store).remember({...account,refreshToken:'  '}),/Invalid session/);
});
