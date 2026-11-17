import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('Expo 58 group media uses Blob-backed native File and expo fetch, not old URI form object',()=>{
  const source=read('../groupMedia.ts');
  assert.ok(source.includes("import {File} from 'expo-file-system';"));
  assert.ok(source.includes("import {fetch as expoFetch} from 'expo/fetch';"));
  assert.ok(source.includes('nativeFile=new File(asset.uri);'));
  assert.ok(source.includes("ImageManipulator.manipulate(asset.uri)"));
  assert.ok(source.includes("ImageManipulator.SaveFormat.JPEG"));
  assert.ok(source.includes("form.append('upload',nativeFile,filename);"));
  assert.ok(source.includes('nativeFile.size'));
  assert.ok(!source.includes('as unknown as Blob'));
  assert.ok(!source.includes("form.append('upload',{"));
  assert.ok(!source.includes('FileReader'));
  assert.ok(!source.includes('readAsStringAsync'));
});

test('multipart request retains authenticated API, no redirect token leakage, timeout and backend field',()=>{
  const source=read('../groupMedia.ts');
  assert.ok(source.includes("method:'POST',redirect:'error'"));
  assert.ok(source.includes("Authorization:'Bearer '+token"));
  assert.ok(source.includes("Accept:'application/json'"));
  assert.ok(source.includes("new AbortController()"));
  assert.ok(source.includes("body:form,signal:controller.signal"));
  assert.ok(!source.includes("SUPABASE_SERVICE_ROLE"));
  assert.ok(!source.includes("base64"));
});

test('SDK checker installs and verifies new native FileSystem module before QR',()=>{
  const checker=read('../../scripts/check_mobile_sdk.cjs');
  const script=read('../../scripts/start_mobile_demo_windows.ps1');
  assert.ok(checker.includes("node_modules/expo-file-system/package.json"));
  assert.ok(checker.includes("installedFileSystem"));
  assert.ok(script.includes("if ($migrationNeeded)"));
  assert.ok(script.includes("npm install --no-audit --no-fund"));
  assert.ok(script.includes("npx expo install --fix --npm"));
  assert.ok(script.indexOf("check_mobile_sdk.cjs")<script.indexOf("npx expo start"));
});
