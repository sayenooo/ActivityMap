#!/usr/bin/env node
'use strict';
/**
 * ActivityMap v120: dependency reproducibility gate. Offline, read-only.
 * It never runs npm, reads mobile/.env, or prints dependency file contents.
 * Unlike check_mobile_sdk.cjs, it needs NO installed node_modules.
 */
const fs = require('node:fs');
const path = require('node:path');

function inspectLockfile(manifest, lock) {
  const issues = [];
  if (!manifest || typeof manifest !== 'object' ||
      !manifest.dependencies || typeof manifest.dependencies !== 'object' ||
      !/^~?58\./.test(manifest.dependencies.expo || '')) {
    issues.push('mobile/package.json must require Expo SDK 58');
  }
  const root = lock && typeof lock === 'object' ? lock.packages?.[''] : null;
  if (!root || ![2, 3].includes(lock.lockfileVersion)) {
    issues.push('mobile/package-lock.json is absent or not an npm v2/v3 lockfile');
  } else if (manifest && typeof manifest === 'object') {
    for (const kind of ['dependencies', 'devDependencies']) {
      const expected = manifest[kind] || {};
      const locked = root[kind] || {};
      if (!expected || typeof expected !== 'object' || !locked ||
          typeof locked !== 'object') {
        issues.push('Invalid ' + kind + ' section');
        continue;
      }
      const names = [...new Set([...Object.keys(expected), ...Object.keys(locked)])].sort();
      for (const name of names) {
        if (expected[name] !== locked[name]) {
          // Do not print values: the lockfile is the sole expected source of truth.
          issues.push('Unsynchronized ' + kind + ': ' + name);
        }
      }
    }
  }
  if (root && !/^58\./.test(lock.packages?.['node_modules/expo']?.version || '')) {
    issues.push('Resolved node_modules/expo must be SDK 58');
  }
  return { ready: issues.length === 0, issues };
}

function inspectCheckout(root = path.resolve(__dirname, '..')) {
  const read = name => {
    try { return JSON.parse(fs.readFileSync(path.join(root, 'mobile', name), 'utf8')); }
    catch { return null; }
  };
  return inspectLockfile(read('package.json'), read('package-lock.json'));
}

if (require.main === module) {
  const result = inspectCheckout();
  process.stdout.write('ActivityMap v120 npm lockfile: ' +
    (result.ready ? 'READY' : 'BLOCKED') + '\n');
  for (const issue of result.issues) process.stdout.write(' - ' + issue + '\n');
  if (!result.ready) {
    process.stdout.write('Fix locally from mobile/: npm install --no-audit --no-fund\n');
    process.stdout.write('Safe read-only diagnosis from repo root: node scripts/repair_mobile_lockfile_v174.cjs\n');
    process.stdout.write('Then: npx expo install --fix --npm; npm ci; npm run typecheck; npm test\n');
    process.stdout.write('Commit the generated mobile/package-lock.json (and package.json if changed).\n');
  }
  if (!result.ready && process.argv.includes('--strict')) process.exitCode = 1;
}

module.exports = { inspectLockfile, inspectCheckout };
