import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const checker = new URL('../../scripts/check_mobile_sdk.cjs', import.meta.url);

function temporaryProject(action) {
  const root = mkdtempSync(join(tmpdir(), 'activitymap-sdk-'));
  try {
    mkdirSync(join(root, 'node_modules', 'expo'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'expo-secure-store'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'expo-file-system'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'expo-image-manipulator'), { recursive: true });
    mkdirSync(join(root, 'node_modules', 'expo-clipboard'), { recursive: true });
    const pkg = structuredClone(manifest);
    const lock = {
      packages: {
        '': { dependencies: {...pkg.dependencies}, devDependencies: {...pkg.devDependencies} }
      }
    };
    const installed = { version: '58.0.17' };
    const installedSecure = { version: '58.0.3' };
    const installedFiles = { version: '58.0.13' };
    const installedManipulator = { version: '58.0.16' };
    const installedClipboard = { version: '58.0.4' };
    const write = () => {
      writeFileSync(join(root, 'package.json'), JSON.stringify(pkg));
      writeFileSync(join(root, 'package-lock.json'), JSON.stringify(lock));
      writeFileSync(join(root, 'node_modules', 'expo', 'package.json'), JSON.stringify(installed));
      writeFileSync(join(root, 'node_modules', 'expo-secure-store', 'package.json'), JSON.stringify(installedSecure));
      writeFileSync(join(root, 'node_modules', 'expo-file-system', 'package.json'), JSON.stringify(installedFiles));
      writeFileSync(join(root, 'node_modules', 'expo-image-manipulator', 'package.json'), JSON.stringify(installedManipulator));
      writeFileSync(join(root, 'node_modules', 'expo-clipboard', 'package.json'), JSON.stringify(installedClipboard));
    };
    write();
    action({ root, pkg, lock, installed, installedSecure, installedFiles, installedManipulator, installedClipboard, write });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function result(root) {
  return spawnSync(process.execPath, [fileURLToPath(checker), root], {
    encoding:'utf8'
  });
}

test('mobile dependency target matches Expo Go SDK 58', () => {
  const deps = manifest.dependencies;
  assert.match(deps.expo, /^~58\.0\./);
  assert.equal(deps.react, '19.3.0');
  assert.match(deps['react-native'], /^0\.88\./);
  assert.equal(deps['react-native-maps'], '1.29.11');
  assert.equal(deps['expo-secure-store'], '~58.0.3');
  // Expo's SDK 58-compatible patch may be auto-aligned by `expo install --fix`.
  // A patch-only change should not block Metro before the stricter
  // `expo install --check` command verifies native compatibility.
  const fileSystemSdk = /^~58\.0\.(\d+)$/.exec(deps['expo-file-system']);
  assert.ok(fileSystemSdk, 'expo-file-system must stay on SDK 58.0.x');
  assert.ok(Number(fileSystemSdk[1]) >= 13,
    'expo-file-system must not regress below the known SDK 58 baseline');
  assert.equal(deps['expo-image-manipulator'], '~58.0.16');
  assert.equal(deps['expo-clipboard'], '~58.0.4');
  assert.match(manifest.devDependencies['@types/react'], /^~19\.3\./);
});

test('Windows SDK checker reports READY with synchronized lock and installed Expo', () => {
  temporaryProject(({root}) => {
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'READY');
  });
});

test('Windows SDK checker requires migration for old SDK 57 lockfile', () => {
  temporaryProject(({root,lock,write}) => {
    lock.packages[''].dependencies.expo = '~57.0.29';
    write();
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker requires migration for installed Expo Go SDK 57', () => {
  temporaryProject(({root,installed,write}) => {
    installed.version = '57.0.29';
    write();
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker requires migration when secure native storage is absent', () => {
  temporaryProject(({root,installedSecure,write}) => {
    installedSecure.version = '57.0.4';
    write();
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker prevents showing QR for missing native FileSystem', () => {
  temporaryProject(({root,installedFiles,write}) => {
    installedFiles.version = '57.0.0';
    write();
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker prevents showing QR without native image conversion', () => {
  temporaryProject(({root,installedManipulator,write}) => {
    installedManipulator.version = '57.0.0';
    write();
    const resultOfCheck = result(root);
    assert.equal(resultOfCheck.status, 0, resultOfCheck.stderr);
    assert.equal(resultOfCheck.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker requires Expo 58 clipboard before displaying QR',()=>{
 temporaryProject(({root,installedClipboard,write})=>{
   installedClipboard.version='57.0.0';write();
   const r=result(root);
   assert.equal(r.status,0,r.stderr);
   assert.equal(r.stdout,'UPGRADE');
 });
});

test('Windows SDK checker requires lockfile update for a new direct dependency', () => {
  temporaryProject(({root,lock,write}) => {
    delete lock.packages[''].dependencies['expo-secure-store'];
    write();
    const r = result(root);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'UPGRADE');
  });
});

test('Windows SDK checker rejects unsupported old manifest', () => {
  temporaryProject(({root,pkg,write}) => {
    pkg.dependencies.expo = '~57.0.29';
    write();
    const r = result(root);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /must target Expo SDK 58/);
  });
});

test('Expo launcher rejects the wrong git branch or stale ChatScreen before QR',()=>{
 const script = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1',import.meta.url),'utf8');
 assert.ok(script.includes("WRONG ACTIVITYMAP BRANCH"));
 assert.ok(script.includes("STALE ACTIVITYMAP FILES"));
 assert.ok(script.includes("$expectedMarker = 'v98'"));
 assert.ok(script.includes("groupChatHeader98.ts"));
 assert.ok(!script.includes('if (-not $groupSource.Contains($expectedMarker))'),
   'do not reject a working new header because its old version label was removed');
 assert.ok(script.includes("v15.0"));
 assert.ok(script.includes("v17.0"));
 assert.ok(script.includes("Explore v18.0"));
 assert.ok(script.includes("STALE ACTIVITYMAP EXPLORE"));
 assert.ok(script.includes('STALE ACTIVITYMAP DIRECT CHAT'));
 assert.ok(script.includes('STALE ACTIVITYMAP CHATS'));
 assert.ok(script.includes('UnifiedChatsPanel.tsx'));
 assert.ok(script.indexOf('STALE ACTIVITYMAP FILES') < script.indexOf('npm run typecheck'));
});

test('Windows launcher v98 guard accepts actual group header code and checks core behavior',()=>{
 const script=readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1',import.meta.url),'utf8');
 const chat=readFileSync(new URL('../ChatScreen.tsx',import.meta.url),'utf8');
 const model=readFileSync(new URL('../groupChatHeader98.ts',import.meta.url),'utf8');
 const requiredChat=[
  "import {groupChatHeader98} from './groupChatHeader98';",
  'groupChatHeader98(chat.status,membersOpen,membersLoading,',
  '{groupHeader98.subtitle}',
  'onLoadMembers ? <Pressable accessibilityRole="button"',
 ];
 const requiredModel=[
  'export function groupChatHeader98(',
  "status==='READ_ONLY'?'Group chat",
 ];
 for(const fragment of requiredChat){
  assert.ok(script.includes(fragment),'launcher must guard '+fragment);
  assert.ok(chat.includes(fragment),'current source must satisfy '+fragment);
 }
 for(const fragment of requiredModel){
  assert.ok(script.includes(fragment),'launcher must guard model '+fragment);
  assert.ok(model.includes(fragment),'current model must satisfy '+fragment);
 }
 assert.ok(script.includes('if (-not (Test-Path $groupHeader98Path))'),
  'a missing model must fail before Metro');
 assert.ok(script.includes('Group Chat v98 header or participant shortcut missing'));
});

test('Windows launcher v98 guard fails before Expo on a missing or incomplete chat checkout',()=>{
 const script=readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1',import.meta.url),'utf8');
 const guard=script.slice(script.indexOf('# Fail closed on an incomplete or outdated v98'),
  script.indexOf('$localCommit ='));
 assert.ok(guard.length>0&&guard.includes('throw "STALE ACTIVITYMAP FILES:'));
 for(const fragment of [
  "import {groupChatHeader98} from './groupChatHeader98';",
  'groupChatHeader98(chat.status,membersOpen,membersLoading,',
  '{groupHeader98.subtitle}',
  'onLoadMembers ? <Pressable accessibilityRole="button"',
  'export function groupChatHeader98(',
 ]){
  assert.ok(guard.includes(fragment),'the fail-closed guard needs '+fragment);
 }
 assert.ok(script.indexOf('if (-not (Test-Path $groupHeader98Path))')<
   script.indexOf('npm run typecheck'));
 assert.ok(script.indexOf('STALE ACTIVITYMAP FILES: Group Chat v98 header or participant shortcut missing')<
   script.indexOf('npx expo start'));
});

test('Expo Go launcher automatically repairs lockfile and clears old Metro cache', () => {
  const script = readFileSync(new URL('../../scripts/start_mobile_demo_windows.ps1', import.meta.url), 'utf8');
  assert.ok(script.indexOf('npm run typecheck') < script.indexOf('npx expo start'), 'typecheck before Metro');
  assert.ok(script.indexOf('npm test') < script.indexOf('npx expo start'), 'tests before Metro');
  assert.ok(script.includes('npx expo install --fix --npm'), 'SDK migration aligns native dependencies');
  assert.ok(script.includes('npx expo install --check'),
    'Expo validates native package compatibility even if a SDK 58 patch number changes');
  assert.ok(script.includes('check_mobile_sdk.cjs'), 'Windows invokes standalone safe Node checker');
  assert.ok(script.includes("if ($LASTEXITCODE -ne 0 -or $verifiedSdk -ne 'READY')"),
    'never show QR before installed Expo 58 is verified');
  assert.ok(script.includes('Verified local Expo SDK $actualSdk'),
    'print the installed SDK version before starting Metro');
  assert.ok(script.includes('[int]$Port = 8093'), 'use a separate default port from stale SDK 57 Metro on 8081');
  assert.ok(script.includes('npx expo start --clear --port $Port'),
    'new Metro must use the dedicated port and reset cache');
  assert.ok(script.includes('npx expo start --clear --port $Port --tunnel'),
    'tunnel mode must also avoid the stale default Metro port');
  assert.ok(!script.includes("Get-Content 'package-lock.json' -Raw | ConvertFrom-Json"),
    'Windows PowerShell 5.1 cannot parse empty npm lockfile package key');
});
