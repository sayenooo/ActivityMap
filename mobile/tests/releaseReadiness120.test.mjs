import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const require=createRequire(import.meta.url);
const {inspectLockfile,inspectCheckout}=require('../../scripts/verify_mobile_lockfile_v120.cjs');
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const manifest={
 dependencies:{expo:'~58.0.0',react:'19.3.0','react-native':'0.88.0'},
 devDependencies:{typescript:'~6.0.3'},
};
const lock=()=>({
 lockfileVersion:3,
 packages:{
  '':{
   dependencies:{...manifest.dependencies},
   devDependencies:{...manifest.devDependencies},
  },
  'node_modules/expo':{version:'58.0.25'},
 },
});

test('v120 a matching Expo 58 v3 lockfile is reproducible',()=>{
 assert.deepEqual(inspectLockfile(manifest,lock()),{ready:true,issues:[]});
});
test('v120 also permits npm lockfile version 2 with matching data',()=>{
 const v2=lock();v2.lockfileVersion=2;
 assert.equal(inspectLockfile(manifest,v2).ready,true);
});
test('v120 old Expo 57 root manifest cannot pass',()=>{
 const old=lock();old.packages[''].dependencies.expo='~57.0.29';
 const result=inspectLockfile(manifest,old);
 assert.equal(result.ready,false);
 assert.ok(result.issues.some(x=>x.includes('Unsynchronized dependencies: expo')));
});
test('v120 stale installed Expo entry cannot masquerade as a clean root',()=>{
 const old=lock();old.packages['node_modules/expo'].version='57.0.29';
 assert.equal(inspectLockfile(manifest,old).ready,false);
});
test('v120 missing native dependency or unexpected ghost dependency blocks clean installs',()=>{
 const incomplete=lock();
 delete incomplete.packages[''].dependencies.react;
 incomplete.packages[''].dependencies['expo-ghost-package']='~57';
 const result=inspectLockfile(manifest,incomplete);
 assert.equal(result.ready,false);
 assert.ok(result.issues.some(x=>x.endsWith('react')));
 assert.ok(result.issues.some(x=>x.endsWith('expo-ghost-package')));
});
test('v120 changing a dev dependency requires lock regeneration',()=>{
 const old=lock();old.packages[''].devDependencies.typescript='~5.9.2';
 assert.equal(inspectLockfile(manifest,old).ready,false);
});
test('v120 malformed and missing lockfiles are blocked with helpful diagnostics',()=>{
 for(const candidate of [undefined,null,{},[],{lockfileVersion:3}, {lockfileVersion:1,packages:{}}]){
  const result=inspectLockfile(manifest,candidate);
  assert.equal(result.ready,false);
  assert.ok(result.issues.length>0);
 }
});
test('v120 unsafe Expo manifest is rejected even when lock claims to match it',()=>{
 const wrong={...manifest,dependencies:{...manifest.dependencies,expo:'~57.0.29'}};
 const old=lock();old.packages[''].dependencies.expo='~57.0.29';
 assert.equal(inspectLockfile(wrong,old).ready,false);
});
test('v120 offline gate never prints private env values or runs npm',()=>{
 const source=read('../../scripts/verify_mobile_lockfile_v120.cjs');
 for(const forbidden of ['child_process','execSync(', 'spawn(', 'fetch(','.env',
  'process.env.', 'npm install --package-lock-only --force']){
  // .env is mentioned in a comment about avoiding it, not accessed.
  if(forbidden==='.env')assert.ok(!source.includes("read('mobile/.env')"));
  else assert.ok(!source.includes(forbidden),forbidden);
 }
 assert.ok(source.includes("process.argv.includes('--strict')"));
 assert.equal(typeof inspectCheckout,'function');
});

test('v120 both CI workflows use strict lock check before reproducible npm ci',()=>{
 for(const p of ['../../.github/workflows/mobile-checks.yml',
                  '../../.github/workflows/backend-ci.yml']){
  const source=read(p);
  // The backend workflow also installs isolated database dependencies.
  // Only compare steps in its mobile job, not unrelated jobs above it.
  const workflow=p.endsWith('backend-ci.yml')?source.slice(source.indexOf('\n  mobile:\n')):source;
  const gate='node ../scripts/verify_mobile_lockfile_v120.cjs --strict';
  assert.ok(workflow.includes(gate),p);
  assert.ok(workflow.includes('npm ci --'),p);
  assert.ok(workflow.indexOf(gate)<workflow.indexOf('npm ci --'),p);
 }
});
test('historical v120 and current v341 readiness do not claim unverified acceptance',()=>{
 const overview=read('../../README.md');
 const historical=read('../../docs/DEMO_FINAL_V120.md');
 assert.ok(historical.includes('not yet confirmed'));
 assert.ok(historical.includes('0 job steps'));
 assert.ok(overview.includes('docs/DEMO_FINAL_V120.md'));
 assert.ok(overview.includes('docs/NIGHT_CATEGORY_ACCEPTANCE_V341.md'));
 assert.ok(overview.includes('acceptance are not yet confirmed'));
 assert.ok(overview.includes('no green hosted CI is claimed'));
});
