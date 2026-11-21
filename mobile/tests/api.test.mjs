import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api, ApiHttpError } from '../api.ts';

function fakeResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  };
}

test('GET returns validated JSON and forwards a bearer token', async () => {
  let url, options;
  const fetcher = async (u, opts) => {
    url = u;
    options = opts;
    return fakeResponse(200, '[{"id":"event-id"}]');
  };
  const rows = await api('/activities', 'secret-access-token', 'GET', undefined, fetcher);
  assert.deepEqual(rows, [{ id: 'event-id' }]);
  assert.equal(url.endsWith('/api/v1/activities'), true);
  assert.equal(options.headers.Authorization, 'Bearer secret-access-token');
  assert.equal(options.headers['Content-Type'], undefined);
});

test('POST serializes JSON and safely handles 401', async () => {
  const fetcher = async (_, options) => {
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), { content: 'hello' });
    assert.equal(options.headers['Content-Type'], 'application/json');
    return fakeResponse(401, '{"detail":"a secret database response"}');
  };
  await assert.rejects(
    api('/activities/123/messages', 'secret-token', 'POST', { content: 'hello' }, fetcher),
    error => error.message === 'Please sign in again.' && !error.message.includes('secret'),
  );
});

test('server failures do not expose SQL or private details', async () => {
  const fetcher = async () => fakeResponse(503, '{"detail":"database password private-value"}');
  await assert.rejects(api('/activities', undefined, 'GET', undefined, fetcher),
    error => error.message === 'ActivityMap server is temporarily unavailable.');
});

test('HTTP validation failures preserve safe detail and numeric status', async () => {
  const fetcher = async () => fakeResponse(422, '{"detail":"Invalid activity time"}');
  await assert.rejects(api('/activities', undefined, 'POST', {}, fetcher),
    error => error instanceof ApiHttpError && error.status === 422
      && error.message === 'Invalid activity time');
});

test('offline requests produce a human-readable network error', async () => {
  const fetcher = async () => { throw new TypeError('host=internal.example token=secret'); };
  await assert.rejects(api('/activities', undefined, 'GET', undefined, fetcher),
    error => error.message.includes('Cannot connect') && !error.message.includes('secret'));
});

test('malformed HTML errors never break JSON parsing or expose raw content', async () => {
  const fetcher = async () => fakeResponse(502, '<html>nginx internal details</html>');
  await assert.rejects(api('/activities', undefined, 'GET', undefined, fetcher),
    error => error.message === 'ActivityMap server is temporarily unavailable.');
});

test('timeout while reading response body is reported as a timeout', async () => {
  const aborted = Object.assign(new Error('raw network details must not leak'), { name: 'AbortError' });
  const fetcher = async () => ({
    ok: true, status: 200,
    text: async () => { throw aborted; },
  });
  await assert.rejects(
    api('/activities', undefined, 'GET', undefined, fetcher),
    error => error.message === 'Request timed out. Check your network and retry.',
  );
});

test('an unreadable response body cannot reveal network internals', async () => {
  const fetcher = async () => ({
    ok: true, status: 200,
    text: async () => { throw new Error('private TLS/cookie information'); },
  });
  await assert.rejects(
    api('/activities', undefined, 'GET', undefined, fetcher),
    error => error.message === 'Cannot connect to ActivityMap. Check your network and backend address.',
  );
});

test('login and bearer requests opt out of HTTP redirects', async () => {
  const options = [];
  const fetcher = async (_url, opts) => {
    options.push(opts);
    return fakeResponse(200, '{}');
  };
  await api('/auth/login', undefined, 'POST', { email: 'test@example.com', password: 'test-password' }, fetcher);
  await api('/activities', 'test-jwt', 'GET', undefined, fetcher);
  assert.equal(options.length, 2);
  assert.equal(options[0].redirect, 'error');
  assert.equal(options[1].redirect, 'error');
  assert.equal(options[1].headers.Authorization, 'Bearer test-jwt');
});
