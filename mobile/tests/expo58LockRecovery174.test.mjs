import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const require=createRequire(import.meta.url);
const {run174,lockRepairDecision174}=
  require('../../scripts/repair_mobile_lockfile_v174.cjs');
const source=readFileSync(new URL('../../scripts/repair_mobile_lockfile_v174.cjs',
  import.meta.url),'utf8');
const ready={ready:true,issues:[]};
const blocked={ready:false,issues:[
  'Unsynchronized dependencies: expo','Resolved node_modules/expo must be SDK 58'
]};
function scenario({snapshots=[blocked],dirty='',npmStatus=0,
  gitStatus=0,args=[],version}={}){
  const calls=[],out=[],err=[];let reads=0;
  const code=run174(args,{
    root:path.resolve('mock-activitymap'),
    inspect:()=>snapshots[Math.min(reads++,snapshots.length-1)],
    stdout:{write:x=>out.push(x)},
    stderr:{write:x=>err.push(x)},
    run:(cmd,argv,opts)=>{
      calls.push({cmd,argv,opts});
      if(cmd==='git')return {status:gitStatus,stdout:dirty};
      return {status:npmStatus};
    },
  });
  return {code,calls,out:out.join(''),err:err.join(''),reads};
}

test('v174 ready local SDK 58 lock never starts npm or git',()=>{
 const r=scenario({snapshots:[ready],args:['--repair']});
 assert.equal(r.code,0);
 assert.equal(r.calls.length,0);
});
test('v174 ready lock is also accepted in read-only mode',()=>{
 const r=scenario({snapshots:[ready]});
 assert.equal(r.code,0);
 assert.equal(r.calls.length,0);
});
test('v174 default mode only reports drift, without writes',()=>{
 const r=scenario();
 assert.equal(r.code,1);
 assert.equal(r.calls.length,0);
 assert.match(r.out,/BLOCKED/);
});
test('v174 default mode explains explicit repair opt-in',()=>{
 const r=scenario();
 assert.match(r.out,/--repair/);
});
test('v174 unknown flags are refused before reading any data',()=>{
 const r=scenario({args:['--force']});
 assert.equal(r.code,2);
 assert.equal(r.reads,0);
 assert.equal(r.calls.length,0);
});
test('v174 extra unexpected args never trigger a repair',()=>{
 const r=scenario({args:['--repair','--force']});
 assert.equal(r.code,2);
 assert.equal(r.calls.length,0);
});
test('v174 pure decision accepts already synchronized lock',()=>{
 assert.equal(lockRepairDecision174({ready:true,repair:true,dirty:false,nodeMajor:22}),'ready');
});
test('v174 pure decision keeps report mode nonmutating',()=>{
 assert.equal(lockRepairDecision174({ready:false,repair:false,dirty:false,nodeMajor:22}),'report');
});
test('v174 pure decision prevents repair over local edited files',()=>{
 assert.equal(lockRepairDecision174({ready:false,repair:true,dirty:true,nodeMajor:22}),'protect-local-changes');
});
test('v174 pure decision requires Node 22 for supported repair',()=>{
 assert.equal(lockRepairDecision174({ready:false,repair:true,dirty:false,nodeMajor:20}),'require-node22');
 assert.equal(lockRepairDecision174({ready:false,repair:true,dirty:false,nodeMajor:18}),'require-node22');
});
test('v174 pure decision permits clean Node 22 lock regeneration',()=>{
 assert.equal(lockRepairDecision174({ready:false,repair:true,dirty:false,nodeMajor:22}),'repair-lock');
});
test('v174 modified lockfile is protected and not overwritten',()=>{
 const r=scenario({args:['--repair'],dirty:' M mobile/package-lock.json\n'});
 assert.equal(r.code,1);
 assert.equal(r.calls.length,1);
 assert.equal(r.calls[0].cmd,'git');
 assert.match(r.err,/Protected existing local/);
});
test('v174 modified manifest is protected as well',()=>{
 const r=scenario({args:['--repair'],dirty:' M mobile/package.json\n'});
 assert.equal(r.code,1);
 assert.equal(r.calls.length,1);
});
test('v174 git status failure aborts before npm',()=>{
 const r=scenario({args:['--repair'],gitStatus:128});
 assert.equal(r.code,1);
 assert.equal(r.calls.length,1);
 assert.match(r.err,/Git status unavailable/);
});
test('v174 git status checks only two package files',()=>{
 const r=scenario({args:['--repair'],dirty:' M mobile/package-lock.json\n'});
 assert.deepEqual(r.calls[0].argv,
  ['status','--porcelain','--','mobile/package.json','mobile/package-lock.json']);
});
test('v174 clean repair runs only git status and lockfile regeneration',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 assert.equal(r.code,0);
 assert.equal(r.calls.length,2);
});
test('v174 npm uses package-lock-only without install scripts or audit',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 const argv=r.calls[1].argv;
 for(const flag of ['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund'])
  assert.ok(argv.includes(flag),flag);
});
test('v174 npm cwd is exactly the mobile subdirectory',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 assert.equal(path.basename(r.calls[1].opts.cwd),'mobile');
});
test('v174 npm launch explicitly does not request a push or commit',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 assert.equal(r.calls.filter(c=>c.cmd==='git').length,1);
 assert.ok(!r.calls.some(c=>c.argv.includes('push')||c.argv.includes('commit')||
   c.argv.includes('reset')));
});
test('v174 repair success rechecks strict lock state after npm',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 assert.equal(r.reads,2);
 assert.match(r.out,/READY: Expo 58/);
});
test('v174 npm failure stops without claiming READY',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready],npmStatus:1});
 assert.equal(r.code,1);
 assert.equal(r.reads,1);
 assert.doesNotMatch(r.out,/READY: Expo 58/);
});
test('v174 unresolved lock blocks and does not claim success',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,blocked]});
 assert.equal(r.code,1);
 assert.match(r.err,/Still BLOCKED/);
});
test('v174 no-issue report never performs git operations',()=>{
 const r=scenario({snapshots:[blocked],args:[]});
 assert.equal(r.calls.length,0);
});
test('v174 output never includes manifest values or private credentials',()=>{
 const r=scenario();
 assert.ok(!r.out.includes('EXPO_PUBLIC_'));
 assert.ok(!r.err.includes('token'));
});
test('v174 does not touch the app API or backend',()=>{
 assert.ok(!source.includes('Supabase'));
 assert.ok(!source.includes('onSend('));
 assert.ok(!source.includes('backend/.env'));
});
test("v174 never resets or forcibly modifies user's git branch",()=>{
 for(const bad of ['git reset','git checkout','git clean','git push',
    'git switch','git add','git commit','--force','--hard'])
   assert.ok(!source.includes(bad),bad);
});
test('v174 intentionally guards both package files from overwrite',()=>{
 assert.ok(source.includes("'mobile/package.json','mobile/package-lock.json'"));
 assert.ok(source.includes("decision==='protect-local-changes'"));
});
test('v174 uses existing strict v120 lock verifier as single truth',()=>{
 assert.ok(source.includes("require('./verify_mobile_lockfile_v120.cjs')"));
 assert.ok(source.includes('const final=inspect(root);'));
});
test('v174 has only one explicit write path and defaults read-only',()=>{
 assert.ok(source.includes("const isRepair=argv.includes('--repair')"));
 assert.ok(source.includes('if(!isRepair){'));
 assert.ok(source.includes("['install','--package-lock-only'")===false);
 assert.ok(source.includes("'install','--package-lock-only','--ignore-scripts'"));
});
test('v174 never stages a generated lockfile as a fake success',()=>{
 const r=scenario({args:['--repair'],snapshots:[blocked,ready]});
 assert.doesNotMatch(r.out,/nothing was committed/);
 assert.match(r.out,/Review: git diff -- mobile\/package-lock.json/);
});
