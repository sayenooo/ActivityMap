import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('mobile preview tracks iPhone Expo Go SDK 58 and its compatible native stack', () => {
  const deps = manifest.dependencies;
  assert.match(deps.expo, /^~58\.0\./);
  assert.equal(deps.react, '19.3.0');
  assert.match(deps['react-native'], /^0\.88\./);
  assert.equal(deps['react-native-maps'], '1.29.11');
  assert.match(manifest.devDependencies['@types/react'], /^~19\.3\./);
});

test('Expo Go launch invokes tests before showing a QR code', () => {
  const script = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1', import.meta.url), 'utf8');
  assert.ok(script.indexOf('npm run typecheck') < script.indexOf('npx expo start'), 'typecheck before Metro');
  assert.ok(script.indexOf('npm test') < script.indexOf('npx expo start'), 'tests before Metro');
  assert.ok(script.includes('npx expo install --fix --npm'), 'SDK migration aligns native dependencies');
  assert.ok(script.includes("node -e 'const m=require("), 'lockfile is inspected with Node, not Windows PowerShell 5.1');
  assert.ok(!script.includes("Get-Content 'package-lock.json' -Raw | ConvertFrom-Json"),
    'Windows PowerShell 5.1 cannot parse empty npm lockfile package key');
});
