#!/usr/bin/env node
'use strict';
// Print exactly READY or UPGRADE for the Windows Expo Go launcher.
// JSON parsing lives in Node so the npm lockfile's empty package-root key
// works on Windows PowerShell 5.1 without dangerous shell quoting.
const fs = require('node:fs');
const path = require('node:path');
const mobile = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../mobile');
const read = file => JSON.parse(fs.readFileSync(path.join(mobile, file), 'utf8'));
try {
  const manifest = read('package.json');
  if (!/^~?58\./.test(manifest.dependencies?.expo || '')) {
    throw new Error('ActivityMap package.json must target Expo SDK 58');
  }
  let lock = null;
  try { lock = read('package-lock.json'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  let installedExpo = '';
  try { installedExpo = read('node_modules/expo/package.json').version; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  const packages = ['expo', 'react', 'react-native', 'react-native-maps'];
  const lockedDeps = lock?.packages?.['']?.dependencies;
  const lockMatches = !!lockedDeps && packages.every(name =>
    lockedDeps[name] === manifest.dependencies[name]
  ) && lock.packages[''].devDependencies?.['@types/react'] === manifest.devDependencies?.['@types/react'];
  const installedMatches = /^58\./.test(installedExpo);
  process.stdout.write(lockMatches && installedMatches ? 'READY' : 'UPGRADE');
} catch (error) {
  console.error('SDK check failed: ' + error.message);
  process.exitCode = 1;
}
