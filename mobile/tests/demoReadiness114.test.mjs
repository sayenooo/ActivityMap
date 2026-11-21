import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const gate=require('../../scripts/demo_readiness_v114.cjs');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const launcher=readFileSync(path.join(root,'scripts/start_mobile_demo_windows.ps1'),'utf8');

test('v114 parses Expo .env safely with quotes, comments and CRLF',()=>{
 const env=gate.parseEnv('# comment\r\nEXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL="https://api.example.org/"\r\nEXPO_PUBLIC_ACTIVITYMAP_TILE_URL=https://tiles.example.org/{z}/{x}/{y}.png # permitted\r\n');
 assert.equal(env.get('EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL'),'https://api.example.org/');
 assert.equal(env.get('EXPO_PUBLIC_ACTIVITYMAP_TILE_URL'),'https://tiles.example.org/{z}/{x}/{y}.png');
 assert.equal(env.size,2);
});
test('v114 rejects duplicate and malformed environment keys',()=>{
 assert.throws(()=>gate.parseEnv('A=1\nA=2'),/Duplicate/);
 assert.throws(()=>gate.parseEnv('NOT AN ENV VALUE'),/Malformed/);
 assert.throws(()=>gate.parseEnv('EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://good\nEXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://bad'),/Duplicate/);
});
test('v114 accepts a bare HTTPS origin with optional port and slash',()=>{
 for(const value of ['https://api.example.org',' https://api.example.org/ ',
  'https://api.example.org:8443/']){
  assert.match(gate.validateApiOrigin(value),/^https:\/\/api\.example\.org/);
 }
});
test('v114 blocks local-only URL on a real iPhone or Android phone',()=>{
 for(const origin of ['http://localhost:8000','http://127.0.0.1:8000',
  'http://10.0.2.2:8000','http://[::1]:8000']){
  assert.throws(()=>gate.validateApiOrigin(origin),/requires HTTPS/);
 }
});
test('v114 allows local HTTP only with explicit emulator opt-in',()=>{
 assert.equal(gate.validateApiOrigin('http://10.0.2.2:8000',true),'http://10.0.2.2:8000');
 assert.equal(gate.validateApiOrigin('http://localhost:8000/',true),'http://localhost:8000');
 assert.throws(()=>gate.validateApiOrigin('http://192.168.1.100:8000',true),/requires HTTPS/);
 assert.throws(()=>gate.validateApiOrigin('https://localhost:8000',true),/Physical phone cannot reach/);
});
test('v114 refuses API paths, fragments, password, query and mixed schemes',()=>{
 for(const value of [
  'https://api.example.org/api/v1','https://api.example.org/ready',
  'https://api.example.org?token=abc','https://api.example.org/#secret',
  'https://user:pass@api.example.org','ftp://api.example.org',
  'https://api.example.org:bad','http://public.example.org',
 ]){
  assert.throws(()=>gate.validateApiOrigin(value),value);
 }
});
test('v114 ignores placeholders and env expansions rather than trusting them',()=>{
 for(const origin of ['', '  ', 'https://api.example.org\nHTTP: injected',
  'https://api.example.org\\evil.com',
  'https://api.example.org/'+('$'+'{MALICIOUS}'),
  '$'+'(evil)']){
  assert.throws(()=>gate.validateApiOrigin(origin));
 }
});
test('v114 detects sensitive Expo public variable names and never logs their value',()=>{
 for(const key of ['EXPO_PUBLIC_PRIVATE_TOKEN','EXPO_PUBLIC_SERVICE_ROLE_KEY',
  'EXPO_PUBLIC_PASSWORD','EXPO_PUBLIC_ACCESS_KEY']){
  const secret='do-not-print-me';
  assert.throws(()=>gate.validatePublicEnv(new Map([[key,secret]])),e=>
    e instanceof Error&&!e.message.includes(secret)&&e.message.includes(key));
 }
});
test('v114 allows public tile URL setting and the intended API name',()=>{
 assert.equal(gate.validatePublicEnv(new Map([
  ['EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL','https://api.example.org'],
  ['EXPO_PUBLIC_ACTIVITYMAP_TILE_URL','https://tile.example.org/{z}/{x}/{y}'],
  ['LOCAL_DEVELOPER_NOTE','not exposed'],
 ])),true);
});
test('v114 rejects actual PEM private key text in Expo public values',()=>{
 assert.throws(()=>gate.validatePublicEnv(new Map([
  ['EXPO_PUBLIC_ACTIVITYMAP_TILE_URL','-----BEGIN RSA PRIVATE KEY-----']])) ,/Private key/);
});
test('v114 every design-critical v109–v113 screen is actually in the current checkout',()=>{
 assert.equal(gate.verifyScreens(root),8);
 for(const name of ['App.tsx','OrganizerPanel.tsx','CalendarScreen63.tsx',
  'ChatScreen.tsx','DirectChatPanel.tsx']){
  assert.ok(gate.REQUIRED_SCREENS[name].length>=2,name);
 }
});
test('v114 reports missing or outdated screen instead of showing stale QR',()=>{
 assert.throws(()=>gate.verifyScreens(root,()=>{throw Error('file missing');}),/missing App.tsx/);
 assert.throws(()=>gate.verifyScreens(root,()=>''),/outdated App.tsx/);
});
test('v114 successful offline gate does not need network or secrets',()=>{
 const read=(filename)=>{
  if(filename.endsWith(path.join('mobile','.env')))
    return 'EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://example.org';
  const name=path.basename(filename);
  const markers=gate.REQUIRED_SCREENS[name]||[];
  return markers.join('\n');
 };
 const state=gate.preflight('/virtual',{readFile:read});
 assert.deepEqual(state,{apiKind:'HTTPS staging',screens:8});
});
test('v114 failed preflight has a safe error and no host or secret echo',()=>{
 const read=(filename)=>{
  if(filename.endsWith(path.join('mobile','.env')))
    return 'EXPO_PUBLIC_ACTIVITYMAP_API_BASE_URL=https://user:secret@example.org';
  return (gate.REQUIRED_SCREENS[path.basename(filename)]||[]).join('\n');
 };
 assert.throws(()=>gate.preflight('/virtual',{readFile:read}),error=>
   error instanceof Error&&!error.message.includes('secret')&&
   !error.message.includes('example.org'));
});
test('v114 launch checks code and API before npm tests and QR rendering',()=>{
 assert.ok(launcher.includes("[switch]$AllowLocalApi"));
 assert.ok(launcher.includes("scripts\\demo_readiness_v114.cjs"));
 assert.ok(launcher.includes("& node $demoGate114 $root"));
 assert.ok(launcher.includes("if ($LASTEXITCODE -ne 0) {"));
 assert.ok(launcher.indexOf('node $demoGate114')<launcher.indexOf('& npm run typecheck'));
 assert.ok(launcher.indexOf('node $demoGate114')<launcher.indexOf('& npx expo start'));
 assert.ok(launcher.includes("ACTIVITYMAP v114 PRECHECK MISSING"));
});
test('v114 leaves existing full test, Expo SDK and phone preview gates intact',()=>{
 assert.ok(launcher.includes("check_mobile_sdk.cjs"));
 assert.ok(launcher.includes("& npm run typecheck"));
 assert.ok(launcher.includes("& npm test"));
 assert.ok(launcher.includes("& npx expo install --check"));
 assert.ok(launcher.includes("& npx expo start --clear --port $Port"));
 assert.ok(launcher.includes("& npx expo start --clear --port $Port --tunnel"));
});
test('v114 script makes no network call and never prints raw .env values',()=>{
 const script=readFileSync(path.join(root,'scripts/demo_readiness_v114.cjs'),'utf8');
 for(const forbidden of ['fetch(', 'https.request(', 'execSync(', 'spawn(', 'process.env.EXPO_PUBLIC_']){
  assert.ok(!script.includes(forbidden),forbidden);
 }
 assert.ok(!script.includes('console.log(values'));
 assert.ok(!script.includes('console.log(env'));
});
