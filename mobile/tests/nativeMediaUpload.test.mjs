import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('iOS sends a native File directly, never creates FormData parts',()=>{
 const source=read('../groupMedia.ts');
 assert.ok(source.includes("import {File} from 'expo-file-system';"));
 assert.ok(source.includes("import {fetch as expoFetch} from 'expo/fetch';"));
 assert.ok(source.includes('new File(asset.uri)'));
 assert.ok(source.includes('body:media.file,signal:controller.signal'));
 assert.ok(source.includes('media/raw'));
 assert.ok(!source.includes('new FormData()'));
 assert.ok(!source.includes('as unknown as Blob'));
 assert.ok(!source.includes('FileReader'));
 assert.ok(!source.includes('readAsStringAsync'));
});

test('request sends explicit media mime and keeps bearer token private',()=>{
 const source=read('../groupMedia.ts');
 assert.ok(source.includes("method:'POST',redirect:'error'"));
 assert.ok(source.includes("'Content-Type':media.mime"));
 assert.ok(source.includes("Authorization:'Bearer '+token"));
 assert.ok(source.includes("Accept:'application/json'"));
 assert.ok(source.includes('new AbortController()'));
 assert.ok(!source.includes('SUPABASE_SERVICE_ROLE'));
});

test('Expo FileSystem, native manipulator and SDK alignment remain required',()=>{
 const checker=read('../../scripts/check_mobile_sdk.cjs');
 assert.ok(checker.includes("node_modules/expo-file-system/package.json"));
 assert.ok(checker.includes('installedImageManipulator'));
 const script=read('../../scripts/start_mobile_demo_windows.ps1');
 assert.ok(script.includes('npx expo install --fix --npm'));
 assert.ok(script.indexOf('check_mobile_sdk.cjs')<script.indexOf('npx expo start'));
});
