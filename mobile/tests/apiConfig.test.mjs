import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveApiBaseUrl, apiTimeoutMs } from '../apiConfig.ts';

test('allows secure production API and removes trailing slash', () => {
  assert.equal(resolveApiBaseUrl(' https://api.activitymap.example/ '), 'https://api.activitymap.example');
  assert.equal(resolveApiBaseUrl('https://api.activitymap.example:8443'), 'https://api.activitymap.example:8443');
});

test('allows explicitly approved local development hosts', () => {
  assert.equal(resolveApiBaseUrl('http://10.0.2.2:8000'), 'http://10.0.2.2:8000');
  assert.equal(resolveApiBaseUrl('http://127.0.0.1:8000'), 'http://127.0.0.1:8000');
  assert.equal(resolveApiBaseUrl('http://localhost:8000/'), 'http://localhost:8000');
});

test('rejects credentials over LAN/public plain HTTP', () => {
  for (const address of [
    'http://example.com:8000', 'http://192.168.0.22:8000',
    'http://10.0.2.2.evil.example:8000', 'http://172.16.109.2:8000',
    'ftp://api.activitymap.example',
  ]) {
    assert.throws(() => resolveApiBaseUrl(address), /HTTPS/);
  }
});

test('rejects double-prefixed /api/v1 and arbitrary backend paths', () => {
  for (const address of [
    'https://api.activitymap.example/v1/',
    'https://api.activitymap.example/api/v1',
    'http://10.0.2.2:8000/api/v1',
    'https://api.activitymap.example//other-host',
  ]) {
    assert.throws(() => resolveApiBaseUrl(address), /bare origin/);
  }
});

test('does not allow embedded credentials or query secrets', () => {
  for (const address of [
    'https://user:pass@api.activitymap.example',
    'https://api.activitymap.example?token=secret',
    'https://api.activitymap.example/#secret',
  ]) {
    assert.throws(() => resolveApiBaseUrl(address), /must not contain/);
  }
});

test('rejects invalid addresses', () => {
  assert.throws(() => resolveApiBaseUrl('some-host:8000'), /HTTPS|Invalid/);
  assert.throws(() => resolveApiBaseUrl(''), /Invalid/);
});

test('map discovery gets enough time to wake a sleeping backend, writes do not', () => {
  assert.equal(apiTimeoutMs('/activities', 'GET'), 75_000);
  assert.equal(apiTimeoutMs('/activities', 'POST'), 20_000);
  assert.equal(apiTimeoutMs('/auth/login', 'POST'), 20_000);
  assert.equal(apiTimeoutMs('/activities/123/messages', 'POST'), 20_000);
  assert.equal(apiTimeoutMs('/activities/123/messages', 'GET'), 20_000);
});
