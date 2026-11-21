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

  let installedSecureStore = '';
  try { installedSecureStore = read('node_modules/expo-secure-store/package.json').version; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  let installedFileSystem = '';
  try { installedFileSystem = read('node_modules/expo-file-system/package.json').version; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  let installedImageManipulator = '';
  try { installedImageManipulator = read('node_modules/expo-image-manipulator/package.json').version; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  let installedClipboard = '';
  try { installedClipboard = read('node_modules/expo-clipboard/package.json').version; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }

  // Compare ALL direct manifest requirements, not only Expo itself.
  // This makes -SkipInstall safe when a new native Expo Go module is added.
  const lockedDeps = lock?.packages?.['']?.dependencies;
  const lockedDevDeps = lock?.packages?.['']?.devDependencies;
  const lockMatches = !!lockedDeps && !!lockedDevDeps &&
    Object.entries(manifest.dependencies ?? {}).every(([name, version]) => lockedDeps[name] === version) &&
    Object.entries(manifest.devDependencies ?? {}).every(([name, version]) => lockedDevDeps[name] === version);
  const installedMatches = /^58\./.test(installedExpo) &&
    (!manifest.dependencies?.['expo-secure-store'] || /^58\./.test(installedSecureStore)) &&
    (!manifest.dependencies?.['expo-file-system'] || /^58\./.test(installedFileSystem)) &&
    (!manifest.dependencies?.['expo-image-manipulator'] || /^58\./.test(installedImageManipulator)) &&
    (!manifest.dependencies?.['expo-clipboard'] || /^58\./.test(installedClipboard));
  process.stdout.write(lockMatches && installedMatches ? 'READY' : 'UPGRADE');
} catch (error) {
  console.error('SDK check failed: ' + error.message);
  process.exitCode = 1;
}
